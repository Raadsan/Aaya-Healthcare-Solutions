import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { activeWindow, assertDateWindow, syncProductPromotion } from "../products/productFlags.ts";

const include = {
  product: { select: { id: true, name: true, slug: true, imageUrl: true, price: true } },
};

async function assertProduct(productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new ApiError(400, "Product not found");
  return product;
}

export async function listFeatures(query) {
  const where = {
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.current ? activeWindow() : {}),
  };
  const [items, total] = await Promise.all([
    prisma.productFeature.findMany({
      where,
      include,
      orderBy: [{ startAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.productFeature.count({ where }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function createFeature(body) {
  await assertProduct(body.productId);
  assertDateWindow(body.startAt, body.endAt);
  const feature = await prisma.productFeature.create({
    data: {
      productId: body.productId,
      startAt: body.startAt,
      endAt: body.endAt,
      isActive: body.isActive ?? true,
    },
    include,
  });
  await syncProductPromotion(body.productId);
  return feature;
}

export async function updateFeature(id, body) {
  const existing = await prisma.productFeature.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Featured period not found");

  const startAt = body.startAt ?? existing.startAt;
  const endAt = body.endAt ?? existing.endAt;
  assertDateWindow(startAt, endAt);

  const feature = await prisma.productFeature.update({
    where: { id },
    data: {
      ...(body.startAt !== undefined ? { startAt: body.startAt } : {}),
      ...(body.endAt !== undefined ? { endAt: body.endAt } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include,
  });
  await syncProductPromotion(existing.productId);
  return feature;
}

export async function deleteFeature(id) {
  const existing = await prisma.productFeature.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Featured period not found");
  await prisma.productFeature.delete({ where: { id } });
  await syncProductPromotion(existing.productId);
}
