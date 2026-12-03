import { prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function listStock(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const where = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.productId ? { productId: query.productId } : {}),
    ...(query.inStock ? { quantityOnHand: { gt: 0 } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.inventoryPosition.findMany({
      where,
      include: { warehouse: true, product: { select: { id: true, name: true, slug: true, stockQuantity: true } } },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.inventoryPosition.count({ where }),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}

export async function listMovements(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const where = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.productId ? { productId: query.productId } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      include: {
        warehouse: true,
        product: { select: { id: true, name: true } },
        document: true,
        lot: true,
        stockMovementSerial_movement: { include: { serial: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { occurredAt: "desc" as const },
    }),
    prisma.stockMovement.count({ where }),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}
