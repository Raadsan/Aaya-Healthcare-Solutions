import { ensureProduct, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function listLots(query) {
  const search = query.search?.trim();
  const rows = await prisma.stockLot.findMany({
    where: {
      ...(query.productId ? { productId: query.productId } : {}),
      ...(search ? { lotNumber: { contains: search } } : {}),
    },
    include: { product: { select: { id: true, name: true } } },
    orderBy: { id: "desc" as const },
  });
  return { rows, meta: buildMeta(1, rows.length || 10, rows.length) };
}

export async function createLot(body) {
  await ensureProduct(prisma, body.productId);
  return prisma.stockLot.create({
    data: {
      productId: body.productId,
      lotNumber: body.lotNumber,
      manufacturedAt: body.manufacturedAt ?? null,
      expiresAt: body.expiresAt ?? null,
    },
    include: { product: { select: { id: true, name: true } } },
  });
}
