import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../../../shared/constants.ts";
import { logActivity } from "../../../shared/activityLog.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { applyOrderInventory, reserveOrderItems } from "../../inventory/commerceStock.ts";
import { TX } from "../../inventory/shared.ts";
import { present as presentSettings, getSettings } from "../settings/settingService.ts";
import { activeZone, quoteDelivery } from "../deliveries/deliverySetupService.ts";
import { runGatewayCharge } from "../payments/chargeGateway.ts";
import { paymentProviderFromMethod, toPaymentProvider } from "../payments/paymentProviders.ts";
import { activeWindow, money } from "../products/productFlags.ts";
import { publishOrder } from "../realtime/orderEvents.ts";

const orderInclude = {
  items: true,
  address: true,
  delivery: {
    select: {
      id: true,
      status: true,
      assignedAt: true,
      pickedUpAt: true,
      deliveredAt: true,
      failureReason: true,
      notes: true,
      recipientName: true,
      recipientPhone: true,
      deliveryAddress: true,
      driver: {
        select: {
          id: true,
          vehicleType: true,
          plateNumber: true,
          city: true,
          user: { select: { id: true, fullName: true, phone: true } },
        },
      },
    },
  },
  payments: { orderBy: { id: "desc" as const }, take: 5 },
  request: { select: { id: true, status: true, description: true, imageUrl: true, images: true } },
  customer: { select: { id: true, userId: true, name: true, email: true, phone: true, customerCode: true } },
};

function isCustomer(actor) {
  return actor?.role?.name === CUSTOMER_ROLE;
}

export async function listOrders(query, actor) {
  const customerId = isCustomer(actor) ? actor.customerId : query.customerId;
  const where = {
    ...(customerId ? { customerId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search ? { orderNumber: { contains: query.search } } : {}),
  };
  const countWhere = {
    ...(customerId ? { customerId } : {}),
    ...(query.search ? { orderNumber: { contains: query.search } } : {}),
  };
  const [items, total, grouped] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({
      by: ["status"],
      where: countWhere,
      _count: { _all: true },
    }),
  ]);
  const counts = { pending: 0, process: 0, confirm: 0, reject: 0, return: 0 };
  for (const row of grouped) {
    if (row.status in counts) counts[row.status] = row._count._all;
  }
  return { items, meta: { ...buildMeta(query.page, query.limit, total), counts } };
}

export async function getOrder(id, actor) {
  const order = await prisma.order.findFirst({
    where: {
      id,
      ...(isCustomer(actor) ? { customerId: actor.customerId } : {}),
    },
    include: orderInclude,
  });
  if (!order) throw new ApiError(404, "Order not found");
  return order;
}

export async function placeOrder(customerId, body) {
  const cart = await prisma.cart.findUnique({
    where: { customerId },
    include: { items: true },
  });
  if (!cart?.items.length) throw new ApiError(400, "Cart is empty");

  const method = body.deliveryMethod || "home";
  const address = body.addressId
    ? await prisma.address.findFirst({ where: { id: body.addressId, customerId } })
    : null;
  if (method !== "pickup" && !address) throw new ApiError(404, "Address not found");

  const source = body.source || "other";
  let requestId = null;
  if (source === "customer_request") {
    if (!body.requestId) throw new ApiError(400, "Choose the accepted customer request");
    const request = await prisma.customerRequest.findFirst({
      where: { id: body.requestId, customerId },
    });
    if (!request) throw new ApiError(404, "Customer request not found");
    if (request.status !== "accept") {
      throw new ApiError(400, "Only an accepted request can be turned into an order");
    }
    requestId = request.id;
  }

  const quote = await quoteDelivery();
  let deliveryFee = 0;
  let deliveryZone = null;
  if (method === "home") {
    const zone = await activeZone(body.zoneId);
    if (!zone) throw new ApiError(400, "Choose a delivery district");
    deliveryFee = money(quote.home?.price ?? zone.price);
    deliveryZone = zone.name;
  } else if (method === "pickup") {
    if (!quote.pickup.enabled) throw new ApiError(400, "Store pickup is not available");
    deliveryFee = quote.pickup.price;
  } else if (method === "contact") {
    if (quote.outside && quote.outside.enabled === false) {
      throw new ApiError(400, "Everywhere delivery is not available");
    }
    deliveryFee = 0;
    deliveryZone = address?.district || address?.city || "outside";
  } else {
    throw new ApiError(400, "Choose a delivery method");
  }

  const selectedIds = Array.isArray(body.itemIds) && body.itemIds.length ? new Set(body.itemIds.map(Number)) : null;
  const sourceItems = selectedIds ? cart.items.filter((item) => selectedIds.has(item.id)) : cart.items;
  if (!sourceItems.length) throw new ApiError(400, "Choose at least one product");

  const placed = await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    let discountAmount = 0;
    let taxAmount = 0;
    const lines = [];

    for (const item of sourceItems) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product || !product.isActive) throw new ApiError(400, "A cart product is no longer available");

      let variant = null;
      let unitPrice = product.price;
      if (item.variantId) {
        variant = await tx.productVariant.findFirst({
          where: { id: item.variantId, productId: product.id, isActive: true },
        });
        if (!variant) throw new ApiError(400, "A cart variant is no longer available");
        if (variant.price != null) unitPrice = variant.price;
      }

      const productName = variant ? `${product.name} (${variant.name})` : product.name;

      const discount = await tx.productDiscount.findFirst({
        where: {
          productId: product.id,
          ...activeWindow(),
          OR: [{ targetType: "all" }, { customerId }],
        },
        orderBy: { percent: "desc" as const },
      });
      const percent = discount?.percent ?? 0;
      const gross = money(unitPrice * item.quantity);
      const saved = money(gross * (percent / 100));
      const lineTotal = money(gross - saved);
      const tax = money(lineTotal * ((product.tax || 0) / 100));
      subtotal = money(subtotal + gross);
      discountAmount = money(discountAmount + saved);
      taxAmount = money(taxAmount + tax);
      lines.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        productName,
        quantity: item.quantity,
        unitPrice: money(unitPrice),
        discountPercent: percent,
        lineTotal,
      });
    }

    let userDiscount = null;
    if (body.discountCode) {
      userDiscount = await tx.discount.findFirst({
        where: {
          code: body.discountCode.trim().toUpperCase(),
          isActive: true,
          isExpired: false,
          isUsed: false,
          OR: [{ customerId }, { customerId: null }],
        },
      });
      if (!userDiscount) throw new ApiError(400, "Invalid or expired discount code");
    } else {
      userDiscount = await tx.discount.findFirst({
        where: {
          customerId,
          isActive: true,
          isExpired: false,
          isUsed: false,
        },
        orderBy: { value: "desc" as const },
      });
    }

    let extraDiscountSaved = 0;
    if (userDiscount) {
      const now = new Date();
      if (userDiscount.startsAt > now || (userDiscount.expiresAt && userDiscount.expiresAt < now)) {
        if (body.discountCode) throw new ApiError(400, "Discount code has expired");
        userDiscount = null;
      } else if (userDiscount.minSpend && subtotal < userDiscount.minSpend) {
        if (body.discountCode) throw new ApiError(400, `Minimum spend of $${userDiscount.minSpend} required`);
        userDiscount = null;
      } else {
        if (userDiscount.type === "percentage") {
          extraDiscountSaved = money(subtotal * (userDiscount.value / 100));
          if (userDiscount.maxDiscount && extraDiscountSaved > userDiscount.maxDiscount) {
            extraDiscountSaved = userDiscount.maxDiscount;
          }
        } else {
          extraDiscountSaved = money(Math.min(userDiscount.value, subtotal));
        }
        discountAmount = money(discountAmount + extraDiscountSaved);
      }
    }

    const order = await tx.order.create({
      data: {
        orderNumber: `ORD-${Date.now().toString(36).toUpperCase()}`,
        customerId,
        addressId: address?.id ?? null,
        requestId,
        source,
        status: "pending",
        paymentMethod: body.paymentMethod || "cash",
        subtotal,
        discountAmount,
        taxAmount,
        deliveryMethod: method,
        deliveryFee,
        deliveryZone,
        total: money(Math.max(0, subtotal - discountAmount + taxAmount + deliveryFee)),
        note: body.note ?? null,
        items: { create: lines },
      },
      include: orderInclude,
    });

    if (userDiscount && extraDiscountSaved > 0) {
      await tx.discount_redemption.create({
        data: {
          discountId: userDiscount.id,
          orderId: order.id,
          customerId,
          amountSaved: extraDiscountSaved,
        },
      });

      await tx.discount.update({
        where: { id: userDiscount.id },
        data: {
          usedCount: { increment: 1 },
          isUsed: true,
          isExpired: true,
          usedAt: new Date(),
        },
      });
    }

    return order;
  }, TX);

  const payerPhone = String(body.payerPhone || "").replace(/\D/g, "");
  if (!payerPhone) {
    await prisma.order.delete({ where: { id: placed.id } });
    throw new ApiError(400, "Enter the number you will send the money from");
  }
  const charge = await runGatewayCharge({
    provider: paymentProviderFromMethod(body.paymentMethod),
    phone: payerPhone,
    amount: placed.total,
    description: `Payment for Order #${placed.orderNumber}`,
  });
  if (!charge.success) {
    await prisma.order.delete({ where: { id: placed.id } });
    throw new ApiError(400, charge.message || "Payment failed");
  }

  await prisma.payment.create({
    data: {
      orderId: placed.id,
      amount: placed.total,
      provider: toPaymentProvider(charge.provider),
      phone: charge.phone,
      accountNo: charge.phone,
      transactionId: charge.transactionId,
      referenceId: charge.transactionId,
      status: "SUCCESS",
      paidAt: new Date(),
      description: `Payment for Order #${placed.orderNumber}`,
      responseCode: charge.responseCode,
      responseMsg: charge.message,
      rawResponse: JSON.stringify(charge.gatewayResponse),
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.cartitem.deleteMany({
      where: selectedIds ? { cartId: cart.id, id: { in: [...selectedIds] } } : { cartId: cart.id },
    });
    await reserveOrderItems(tx, placed.items);
  }, TX);

  await publishOrder("order:created", placed);
  await logActivity(null, {
    action: "CREATED",
    description: `Checkout order #${placed.orderNumber}`,
    module: "order",
    entityType: "order",
    entityId: placed.id,
  });
  return placed;
}

export async function createStaffOrder(body, actor) {
  const source = body.source || "other";
  let request = null;
  let requestId = null;
  let customerId = body.customerId;
  if (source === "customer_request") {
    if (!body.requestId) throw new ApiError(400, "Choose the accepted customer request");
    request = await prisma.customerRequest.findUnique({ where: { id: body.requestId } });
    if (!request) throw new ApiError(404, "Customer request not found");
    if (request.status !== "accept") throw new ApiError(400, "Only an accepted request can be used");
    requestId = request.id;
    customerId = request.customerId;
  }

  const customer = await prisma.customers.findUnique({ where: { id: customerId } });
  if (!customer || !customer.isActive) throw new ApiError(400, "Customer not found");

  const address = body.addressId
    ? await prisma.address.findFirst({ where: { id: body.addressId, customerId: customer.id } })
    : await prisma.address.findFirst({ where: { customerId: customer.id, isDefault: true } });

  const items = source === "customer_request" ? [] : body.items || [];
  if (source !== "customer_request" && !items.length) {
    throw new ApiError(400, "Add at least one product");
  }

  const placed = await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    let discountAmount = 0;
    let taxAmount = 0;
    const lines = [];

    if (source === "customer_request") {
      const amount = Number(body.amount || 0);
      lines.push({
        productName: (request?.description || "Customer request").slice(0, 160),
        quantity: 1,
        unitPrice: money(amount),
        discountPercent: 0,
        lineTotal: money(amount),
      });
      subtotal = money(amount);
    }

    for (const item of items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product || !product.isActive) throw new ApiError(400, "A product is no longer available");
      const quantity = Number(item.quantity || 1);
      if (quantity < 1) throw new ApiError(400, "Quantity must be at least 1");

      let variant = null;
      let unitPrice = product.price;
      if (item.variantId) {
        variant = await tx.productVariant.findFirst({
          where: { id: item.variantId, productId: product.id, isActive: true },
        });
        if (!variant) throw new ApiError(400, "A variant is no longer available");
        if (variant.price != null) unitPrice = variant.price;
      }

      const productName = variant ? `${product.name} (${variant.name})` : product.name;
      const discount = await tx.productDiscount.findFirst({
        where: {
          productId: product.id,
          ...activeWindow(),
          OR: [{ targetType: "all" }, { customerId: customer.id }],
        },
        orderBy: { percent: "desc" as const },
      });
      const percent = discount?.percent ?? 0;
      const gross = money(unitPrice * quantity);
      const saved = money(gross * (percent / 100));
      const lineTotal = money(gross - saved);
      const tax = money(lineTotal * ((product.tax || 0) / 100));
      subtotal = money(subtotal + gross);
      discountAmount = money(discountAmount + saved);
      taxAmount = money(taxAmount + tax);
      lines.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        productName,
        quantity,
        unitPrice: money(unitPrice),
        discountPercent: percent,
        lineTotal,
      });
    }

    const order = await tx.order.create({
      data: {
        orderNumber: `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        customerId: customer.id,
        addressId: address?.id ?? null,
        requestId,
        source,
        paymentMethod: body.paymentMethod || "cash",
        status: "pending",
        subtotal,
        discountAmount,
        taxAmount,
        total: money(Math.max(0, subtotal - discountAmount + taxAmount)),
        note: body.note ?? null,
        items: { create: lines },
      },
      include: orderInclude,
    });

    await tx.payment.create({
      data: {
        orderId: order.id,
        amount: order.total,
        provider: paymentProviderFromMethod(body.paymentMethod),
        phone: customer.phone || String(customer.id),
        status: "SUCCESS",
        paidAt: new Date(),
        description: `Staff recorded ${body.paymentMethod || "cash"} payment`,
        responseMsg: body.paymentMethod || "cash",
      },
    });

    await reserveOrderItems(tx, order.items);
    return order;
  }, TX);

  await publishOrder("order:created", placed, { actorUserId: actor?.userId });
  await logActivity(actor, {
    action: "CREATED",
    description: `Staff created order #${placed.orderNumber}`,
    module: "order",
    entityType: "order",
    entityId: placed.id,
  });
  return placed;
}

function formatAddress(address) {
  if (!address) return "";
  return [address.street, address.district, address.city].filter(Boolean).join(", ");
}

async function syncDelivery(tx, order, body, actor) {
  if (body.status === "return") {
    await tx.delivery_assignment.updateMany({
      where: { orderId: order.id },
      data: { status: "return" },
    });
    return;
  }

  if (body.status !== "confirm") return;
  if (!body.driverId) return;

  const driver = await tx.delivery_driver.findUnique({ where: { id: body.driverId } });
  if (!driver || driver.status !== "active") {
    throw new ApiError(400, "Delivery driver is not available");
  }

  const address = order.addressId
    ? await tx.address.findUnique({ where: { id: order.addressId } })
    : null;
  const customer = await tx.customers.findUnique({ where: { id: order.customerId } });

  const payload = {
    driverId: driver.id,
    assignedBy: actor?.userId ?? null,
    status: "delivered",
    deliveredAt: new Date(),
    recipientName: body.recipientName || customer?.name || null,
    recipientPhone: body.recipientPhone || customer?.phone || null,
    deliveryAddress: body.deliveryAddress || formatAddress(address),
    notes: body.note ?? null,
  };
  const existingDelivery = await tx.delivery_assignment.findUnique({ where: { orderId: order.id } });
  if (existingDelivery) {
    await tx.delivery_assignment.update({ where: { id: existingDelivery.id }, data: payload });
  } else {
    await tx.delivery_assignment.create({ data: { orderId: order.id, ...payload } });
  }
}

export async function updateStatus(id, body, actor) {
  const existing = await prisma.order.findUnique({
    where: { id },
    include: { items: true, delivery: true, address: true, customer: true },
  });
  if (!existing) throw new ApiError(404, "Order not found");

  if (isCustomer(actor)) {
    if (existing.customerId !== actor.customerId) throw new ApiError(404, "Order not found");
    if (body.status !== "reject" || existing.status !== "pending") {
      throw new ApiError(400, "You can only cancel a pending order");
    }
  }

  if (existing.status === body.status) return prisma.order.findUnique({ where: { id }, include: orderInclude });

  const updated = await prisma.$transaction(async (tx) => {
    await applyOrderInventory(tx, existing, existing.status, body.status);
    await syncDelivery(tx, existing, body, actor);
    return tx.order.update({
      where: { id },
      data: {
        status: body.status,
        ...(body.note !== undefined ? { note: body.note } : {}),
      },
      include: orderInclude,
    });
  }, TX);

  await publishOrder("order:updated", updated, { actorUserId: actor?.userId });
  await logActivity(actor, {
    action: "UPDATED",
    description: `Order #${existing.orderNumber} status set to ${body.status}.`,
    module: "order",
    entityType: "order",
    entityId: existing.id,
  });
  return updated;
}

export async function recordPayment(id, body, actor) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { payments: { where: { status: "SUCCESS" } } },
  });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.payments.length > 0) {
    throw new ApiError(400, "This order has already been paid for");
  }

  const method = body.method || "cash";

  await prisma.payment.create({
    data: {
      orderId: order.id,
      amount: Number(body.amount),
      provider: paymentProviderFromMethod(method),
      phone: order.customerId ? String(order.customerId) : "cash",
      status: "SUCCESS",
      paidAt: new Date(),
      description: body.note || `Recorded ${method} payment`,
      responseMsg: method,
    },
  });

  const updated = await prisma.order.update({
    where: { id },
    data: { paymentMethod: method },
    include: orderInclude,
  });

  await logActivity(actor, {
    action: "UPDATED",
    description: `Payment ${method} recorded for order #${order.orderNumber}.`,
    module: "order",
    entityType: "order",
    entityId: order.id,
  });
  return updated;
}

export async function getReceipt(id, actor) {
  const order = await getOrder(id, actor);
  const settings = presentSettings(await getSettings());
  return { order, settings };
}

export async function listDeliveryDrivers() {
  return prisma.delivery_driver.findMany({
    where: { status: "active" },
    include: {
      user: { select: { id: true, fullName: true, phone: true } },
    },
    orderBy: { id: "asc" as const },
  });
}

export async function transitionStatus(id, status) {
  return updateStatus(id, { status }, { role: { name: "System" }, userId: null, customerId: null });
}

export async function rateOrder(customerId, id, body) {
  const existing = await prisma.order.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Order not found");
  if (existing.status === "pending" || existing.status === "reject") {
    throw new ApiError(400, "You can rate this order after it is processed");
  }

  return prisma.order.update({
    where: { id },
    data: {
      rating: body.rating,
      ratingComment: body.comment ?? null,
      ratedAt: new Date(),
    },
    include: orderInclude,
  });
}
