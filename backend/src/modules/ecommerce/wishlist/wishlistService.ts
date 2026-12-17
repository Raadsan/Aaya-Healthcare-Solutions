import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";

const include = {
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      imageUrl: true,
      stockQuantity: true,
      isActive: true,
      isFeatured: true,
      discountValue: true,
      discountType: true,
    },
  },
};

export async function listWishlist(customerId) {
  return prisma.wishlistitem.findMany({
    where: { customerId },
    include,
    orderBy: { createdAt: "desc" as const },
  });
}

export async function addWishlist(customerId, productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw new ApiError(404, "Product not found");

  const existing = await prisma.wishlistitem.findUnique({
    where: { customerId_productId: { customerId, productId } },
  });
  if (existing) throw new ApiError(409, "Product is already in the wishlist");

  return prisma.wishlistitem.create({
    data: { customerId, productId },
    include,
  });
}

export async function removeWishlist(customerId, productId) {
  const existing = await prisma.wishlistitem.findUnique({
    where: { customerId_productId: { customerId, productId } },
  });
  if (!existing) throw new ApiError(404, "Wishlist item not found");
  await prisma.wishlistitem.delete({ where: { id: existing.id } });
}
