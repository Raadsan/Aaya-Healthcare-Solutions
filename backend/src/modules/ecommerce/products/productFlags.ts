import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";

export function money(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function activeWindow(now = new Date()) {
  return {
    isActive: true,
    startAt: { lte: now },
    endAt: { gte: now },
  };
}

export function assertDateWindow(startAt, endAt) {
  if (!(startAt instanceof Date) || !(endAt instanceof Date) || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    throw new ApiError(400, "Start and end times are required");
  }
  if (endAt <= startAt) {
    throw new ApiError(400, "End time must be after the start time");
  }
}

export async function syncProductPromotion(productId, db = prisma) {
  const now = new Date();
  const [feature, discount] = await Promise.all([
    db.productFeature.findFirst({ where: { productId, ...activeWindow(now) } }),
    db.productDiscount.findFirst({
      where: { productId, targetType: "all", ...activeWindow(now) },
      orderBy: { percent: "desc" as const },
    }),
  ]);

  await db.product.update({
    where: { id: productId },
    data: {
      isFeatured: Boolean(feature),
      discountType: discount ? "percent" : null,
      discountValue: discount?.percent ?? 0,
    },
  });
}
