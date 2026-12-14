import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { customerUserIds, notifyUsers } from "../notifications/notificationService.ts";
import { activeWindow, assertDateWindow, syncProductPromotion } from "../products/productFlags.ts";

const include = {
  product: { select: { id: true, name: true, slug: true, imageUrl: true, price: true } },
  customer: { select: { id: true, userId: true, name: true, phone: true, email: true, customerCode: true } },
};

export async function listDiscounts(query) {
  const where = {
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.customerId ? { customerId: query.customerId } : {}),
    ...(query.current ? activeWindow() : {}),
  };
  const [items, total] = await Promise.all([
    prisma.productDiscount.findMany({
      where,
      include,
      orderBy: [{ startAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.productDiscount.count({ where }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getDiscount(id) {
  const discount = await prisma.productDiscount.findUnique({
    where: { id },
    include,
  });
  if (!discount) throw new ApiError(404, "Discount not found");
  return discount;
}

export async function createDiscount(body) {
  const product = await prisma.product.findUnique({ where: { id: body.productId } });
  if (!product) throw new ApiError(400, "Product not found");
  assertDateWindow(body.startAt, body.endAt);

  const discount = await prisma.productDiscount.create({
    data: {
      productId: body.productId,
      targetType: body.targetType || "all",
      customerId: body.targetType === "individual" ? body.customerId : null,
      percent: body.percent,
      startAt: body.startAt,
      endAt: body.endAt,
      isActive: body.isActive ?? true,
    },
    include,
  });
  await syncProductPromotion(body.productId);
  await notifyDiscount(discount);
  return discount;
}

async function notifyDiscount(discount) {
  const productName = discount.product?.name || "a product";
  const percent = Number(discount.percent || 0);
  const payload = {
    title: percent ? `${percent}% off ${productName}` : `Discount on ${productName}`,
    message: `A new discount is available on ${productName}.`,
    type: "discount",
    menuKey: MENU_KEYS.PRODUCTS,
    entityType: "product",
    entityId: discount.productId,
  };
  if (discount.targetType === "individual") {
    const userId = discount.customer?.userId;
    if (userId) await notifyUsers([userId], payload);
    return;
  }
  await notifyUsers(await customerUserIds(), payload);
}

export async function updateDiscount(id, body) {
  const existing = await prisma.productDiscount.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Discount not found");
  assertDateWindow(body.startAt ?? existing.startAt, body.endAt ?? existing.endAt);

  const discount = await prisma.productDiscount.update({
    where: { id },
    data: {
      ...(body.targetType !== undefined ? { targetType: body.targetType } : {}),
      ...(body.customerId !== undefined
        ? { customerId: body.targetType === "all" ? null : body.customerId }
        : {}),
      ...(body.percent !== undefined ? { percent: body.percent } : {}),
      ...(body.startAt !== undefined ? { startAt: body.startAt } : {}),
      ...(body.endAt !== undefined ? { endAt: body.endAt } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include,
  });
  await syncProductPromotion(existing.productId);
  if (discount.isActive) await notifyDiscount(discount);
  return discount;
}

export async function deleteDiscount(id) {
  const existing = await prisma.productDiscount.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Discount not found");
  await prisma.productDiscount.delete({ where: { id } });
  await syncProductPromotion(existing.productId);
}
