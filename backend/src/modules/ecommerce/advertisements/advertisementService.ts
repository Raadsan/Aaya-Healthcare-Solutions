import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { activeWindow, assertDateWindow } from "../products/productFlags.ts";
import { removeStoredImage } from "../../../utils/image.ts";

export async function listAds(query) {
  const search = query.search?.trim();
  const finalWhere = {
    ...(query.current ? activeWindow() : {}),
    ...(search ? { title: { contains: search } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.advertisement.findMany({
      where: finalWhere,
      orderBy: [{ startAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.advertisement.count({ where: finalWhere }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function createAd(body) {
  assertDateWindow(body.startAt, body.endAt);
  return prisma.advertisement.create({
    data: {
      title: body.title ?? '',
      imageUrl: body.imageUrl,
      url: body.url ?? null,
      startAt: body.startAt,
      endAt: body.endAt,
      isActive: body.isActive ?? true,
    },
  });
}

export async function updateAd(id, body) {
  const existing = await prisma.advertisement.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Advertisement not found");
  if (body.startAt || body.endAt) {
    assertDateWindow(body.startAt ?? existing.startAt, body.endAt ?? existing.endAt);
  }

  const updated = await prisma.advertisement.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
      ...(body.url !== undefined ? { url: body.url } : {}),
      ...(body.startAt !== undefined ? { startAt: body.startAt } : {}),
      ...(body.endAt !== undefined ? { endAt: body.endAt } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
  });

  if (body.imageUrl && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }
  return updated;
}

export async function deleteAd(id) {
  const existing = await prisma.advertisement.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Advertisement not found");
  await prisma.advertisement.delete({ where: { id } });
  await removeStoredImage(existing.imageUrl);
}
