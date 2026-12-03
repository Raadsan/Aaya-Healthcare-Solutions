import { prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function listReservations(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const where = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.stockReservation.findMany({
      where,
      include: {
        warehouse: true,
        lot: true,
        orderLine: {
          include: {
            product: { select: { id: true, name: true } },
            order: { select: { id: true, orderNumber: true, status: true } },
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.stockReservation.count({ where }),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}
