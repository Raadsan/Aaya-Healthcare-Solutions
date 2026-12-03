import { ApiError, ensureProduct, ensureWarehouse, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

function positionKey(warehouseId, productId) {
  return `${warehouseId}:${productId}`;
}

export async function listReorderRules(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const where = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.productId ? { productId: query.productId } : {}),
  };
  const rules = await prisma.reorderRule.findMany({
    where,
    include: {
      warehouse: true,
      product: { select: { id: true, name: true } },
    },
    orderBy: { id: "desc" as const },
  });
  const positions = rules.length
    ? await prisma.inventoryPosition.findMany({
        where: {
          OR: rules.map((rule) => ({ warehouseId: rule.warehouseId, productId: rule.productId })),
        },
      })
    : [];
  const byKey = new Map(positions.map((row) => [positionKey(row.warehouseId, row.productId), row]));
  const mapped = rules.map((rule) => {
    const position = byKey.get(positionKey(rule.warehouseId, rule.productId));
    const quantityOnHand = Number(position?.quantityOnHand || 0);
    const quantityReserved = Number(position?.quantityReserved || 0);
    const available = quantityOnHand - quantityReserved;
    const minimumQuantity = Number(rule.minimumQuantity);
    const shortfall = Math.max(0, Math.ceil(minimumQuantity - available));
    return {
      ...rule,
      quantityOnHand,
      quantityReserved,
      available,
      shortfall,
      isLow: available <= minimumQuantity,
    };
  });
  const filtered = query.lowOnly ? mapped.filter((row) => row.isLow) : mapped;
  const start = (page - 1) * limit;
  return {
    rows: filtered.slice(start, start + limit),
    meta: buildMeta(page, limit, filtered.length),
  };
}

export async function createReorderRule(body) {
  await ensureWarehouse(prisma, body.warehouseId);
  await ensureProduct(prisma, body.productId);
  return prisma.reorderRule.upsert({
    where: {
      warehouseId_productId: { warehouseId: body.warehouseId, productId: body.productId },
    },
    create: {
      warehouseId: body.warehouseId,
      productId: body.productId,
      minimumQuantity: body.minimumQuantity,
      reorderQuantity: body.reorderQuantity,
    },
    update: {
      minimumQuantity: body.minimumQuantity,
      reorderQuantity: body.reorderQuantity,
    },
    include: {
      warehouse: true,
      product: { select: { id: true, name: true } },
    },
  });
}

export async function deleteReorderRule(id) {
  const existing = await prisma.reorderRule.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Reorder rule not found");
  await prisma.reorderRule.delete({ where: { id } });
}
