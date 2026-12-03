import { ApiError, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function listWarehouses(query) {
  const search = query.search?.trim();
  const rows = await prisma.warehouse.findMany({
    where: {
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(search
        ? { OR: [{ name: { contains: search } }, { code: { contains: search } }] }
        : {}),
    },
    include: { branch: true },
    orderBy: { name: "asc" as const },
  });
  return { rows, meta: buildMeta(1, rows.length || 10, rows.length) };
}

async function defaultBranchId() {
  const existing = await prisma.branch.findFirst({ orderBy: { id: "asc" as const } });
  if (existing) return existing.id;
  const created = await prisma.branch.create({
    data: { code: "MAIN", name: "Main", isActive: true },
  });
  return created.id;
}

export async function createWarehouse(body) {
  const branchId = body.branchId || (await defaultBranchId());
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) throw new ApiError(400, "Branch not found");
  return prisma.warehouse.create({
    data: {
      code: body.code,
      name: body.name,
      branchId,
      isTransit: body.isTransit ?? false,
      isSellable: body.isSellable ?? true,
      isActive: body.isActive ?? true,
    },
    include: { branch: true },
  });
}

export async function updateWarehouse(id, body) {
  const existing = await prisma.warehouse.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Warehouse not found");
  return prisma.warehouse.update({
    where: { id },
    data: {
      ...(body.code !== undefined ? { code: body.code } : {}),
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.branchId !== undefined ? { branchId: body.branchId } : {}),
      ...(body.isTransit !== undefined ? { isTransit: body.isTransit } : {}),
      ...(body.isSellable !== undefined ? { isSellable: body.isSellable } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include: { branch: true },
  });
}

export async function listWarehouseProducts(id) {
  const warehouse = await prisma.warehouse.findUnique({ where: { id } });
  if (!warehouse) throw new ApiError(404, "Warehouse not found");
  const rows = await prisma.inventoryPosition.findMany({
    where: { warehouseId: id, quantityOnHand: { gt: 0 } },
    include: { product: { select: { id: true, name: true } } },
    orderBy: { id: "desc" as const },
  });
  return rows
    .map((row) => {
      const available = Number(row.quantityOnHand) - Number(row.quantityReserved);
      if (available <= 0 || !row.product) return null;
      return {
        id: row.product.id,
        name: row.product.name,
        quantityOnHand: Number(row.quantityOnHand),
        quantityReserved: Number(row.quantityReserved),
        available,
      };
    })
    .filter(Boolean);
}

export async function deleteWarehouse(id) {
  const existing = await prisma.warehouse.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Warehouse not found");
  await prisma.warehouse.delete({ where: { id } });
}
