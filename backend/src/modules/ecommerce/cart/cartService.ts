import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { availableQuantity } from "../../inventory/commerceStock.ts";
import { activeWindow, money } from "../products/productFlags.ts";

const itemInclude = {
  items: {
    include: {
      product: {
        select: { id: true, name: true, slug: true, price: true, imageUrl: true, isActive: true, stockQuantity: true, tax: true },
      },
      variant: true,
    },
    orderBy: { id: "asc" as const },
  },
};

async function loadCart(customerId) {
  return prisma.cart.upsert({
    where: { customerId },
    create: { customerId, status: "active" },
    update: {},
    include: itemInclude,
  });
}

async function present(cart) {
  const items = [];
  for (const item of cart.items) {
    const discount = await prisma.productDiscount.findFirst({
      where: { productId: item.productId, ...activeWindow() },
      orderBy: { percent: "desc" as const },
    });
    const unitPrice = item.variant?.price ?? item.product.price;
    const discountPercent = discount?.percent ?? 0;
    items.push({
      ...item,
      unitPrice,
      discountPercent,
      lineTotal: money(unitPrice * item.quantity * (1 - discountPercent / 100)),
    });
  }
  const customerDiscount = await prisma.discount.findFirst({
    where: {
      customerId: cart.customerId,
      isActive: true,
      isExpired: false,
      isUsed: false,
    },
    orderBy: { value: "desc" as const },
  });
  const subtotal = money(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  const productTotal = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
  return {
    ...cart,
    items,
    customerDiscount,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    total: productTotal,
  };
}

async function findSellable(productId, variantId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw new ApiError(404, "Product not found");

  let variant = null;
  if (variantId) {
    variant = await prisma.productVariant.findFirst({
      where: { id: variantId, productId, isActive: true },
    });
    if (!variant) throw new ApiError(400, "Variant not found");
  }

  const warehouseAvailable = await availableQuantity(prisma, product.id);
  const available = variant
    ? Math.min(Number(variant.stockQuantity), warehouseAvailable)
    : warehouseAvailable;
  return { product, variant, available };
}

export async function getCart(customerId) {
  return present(await loadCart(customerId));
}

export async function addItem(customerId, body) {
  const quantity = body.quantity ?? 1;
  const { product, variant, available } = await findSellable(body.productId, body.variantId);
  if (quantity > available) throw new ApiError(400, "Not enough stock");

  const cart = await prisma.cart.upsert({
    where: { customerId },
    create: { customerId, status: "active" },
    update: { status: "active" },
  });

  const existing = await prisma.cartitem.findFirst({
    where: { cartId: cart.id, productId: product.id, variantId: variant?.id ?? null },
  });

  if (existing) {
    const nextQuantity = existing.quantity + quantity;
    if (nextQuantity > available) throw new ApiError(400, "Not enough stock");
    await prisma.cartitem.update({ where: { id: existing.id }, data: { quantity: nextQuantity } });
  } else {
    await prisma.cartitem.create({
      data: {
        cartId: cart.id,
        productId: product.id,
        variantId: variant?.id ?? null,
        quantity,
      },
    });
  }

  return getCart(customerId);
}

export async function updateItem(customerId, itemId, body) {
  const cart = await prisma.cart.findUnique({ where: { customerId } });
  if (!cart) throw new ApiError(404, "Cart item not found");
  const item = await prisma.cartitem.findFirst({ where: { id: itemId, cartId: cart.id } });
  if (!item) throw new ApiError(404, "Cart item not found");

  const { available } = await findSellable(item.productId, item.variantId);
  if (body.quantity > available) throw new ApiError(400, "Not enough stock");

  await prisma.cartitem.update({ where: { id: item.id }, data: { quantity: body.quantity } });
  return getCart(customerId);
}

export async function removeItem(customerId, itemId) {
  const cart = await prisma.cart.findUnique({ where: { customerId } });
  if (!cart) throw new ApiError(404, "Cart item not found");
  const item = await prisma.cartitem.findFirst({ where: { id: itemId, cartId: cart.id } });
  if (!item) throw new ApiError(404, "Cart item not found");
  await prisma.cartitem.delete({ where: { id: item.id } });
  return getCart(customerId);
}

export async function clearCart(customerId) {
  const cart = await prisma.cart.findUnique({ where: { customerId } });
  if (cart) await prisma.cartitem.deleteMany({ where: { cartId: cart.id } });
  return getCart(customerId);
}
