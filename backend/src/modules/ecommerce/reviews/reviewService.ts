import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";

const include = {
  product: { select: { id: true, name: true, slug: true, imageUrl: true } },
  customer: { select: { id: true, name: true } },
};

export async function listReviews(query) {
  const where = {
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.isApproved !== undefined ? { isApproved: query.isApproved } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.review.count({ where }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function listMine(customerId) {
  return prisma.review.findMany({
    where: { customerId },
    include,
    orderBy: { createdAt: "desc" as const },
  });
}

export async function createReview(customerId, body) {
  const product = await prisma.product.findUnique({ where: { id: body.productId } });
  if (!product || !product.isActive) throw new ApiError(404, "Product not found");

  const existing = await prisma.review.findUnique({
    where: { productId_customerId: { productId: body.productId, customerId } },
  });
  if (existing) throw new ApiError(409, "You already reviewed this product");

  return prisma.review.create({
    data: {
      productId: body.productId,
      customerId,
      rating: body.rating,
      title: body.title ?? null,
      comment: body.comment ?? null,
      isApproved: true,
    },
    include,
  });
}

export async function updateReview(customerId, id, body) {
  const existing = await prisma.review.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Review not found");

  return prisma.review.update({
    where: { id },
    data: {
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.comment !== undefined ? { comment: body.comment } : {}),
      isApproved: true,
    },
    include,
  });
}

export async function deleteReview(customerId, id) {
  const existing = await prisma.review.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Review not found");
  await prisma.review.delete({ where: { id } });
}

export async function setApproval(id, isApproved) {
  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Review not found");
  return prisma.review.update({
    where: { id },
    data: { isApproved },
    include,
  });
}
