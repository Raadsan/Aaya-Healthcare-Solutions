import prisma from "../../../db/prisma.ts";
import { ApiError } from "../../shared/ApiError.ts";

export const TX = { maxWait: 10000, timeout: 30000 };

export function nextNumber(kind, id) {
  const prefix = {
    STOCK_ADJUSTMENT: "ADJ",
    STOCK_TRANSFER: "TRN",
    STOCK_COUNT: "CNT",
    SALES_ORDER: "SAL",
    SALES_RETURN: "SRN",
  }[kind] || "DOC";
  return `${prefix}-${String(id).padStart(6, "0")}`;
}

export function movementKey(kind, id, line) {
  return `${kind}-${id}-${line}`;
}

export async function ensureProduct(tx, productId) {
  const product = await tx.product.findUnique({ where: { id: productId }, select: { id: true, name: true, costPrice: true } });
  if (!product) throw new ApiError(400, "Product not found");
  return product;
}

export async function ensureWarehouse(tx, warehouseId) {
  const warehouse = await tx.warehouse.findUnique({ where: { id: warehouseId } });
  if (!warehouse) throw new ApiError(400, "Warehouse not found");
  if (!warehouse.isActive) throw new ApiError(400, "Warehouse is inactive");
  return warehouse;
}

export async function applyStockChange(tx, {
  warehouseId,
  productId,
  lotId = null,
  quantityDelta,
  valueDelta = null,
  type,
  documentId,
  sourceLineKey,
  transferLineId = null,
  adjustmentLineId = null,
}: any) {
  const product = await ensureProduct(tx, productId);
  const cost = Number(product.costPrice || 0);
  const value = valueDelta ?? Number(quantityDelta) * cost;

  const position = await tx.inventoryPosition.upsert({
    where: { warehouseId_productId: { warehouseId, productId } },
    create: {
      warehouseId,
      productId,
      quantityOnHand: quantityDelta,
      valueBase: value,
    },
    update: {
      quantityOnHand: { increment: quantityDelta },
      valueBase: { increment: value },
      version: { increment: 1 },
    },
  });

  await tx.product.update({
    where: { id: productId },
    data: { stockQuantity: { increment: Math.round(Number(quantityDelta)) } },
  });

  const movement = await tx.stockMovement.create({
    data: {
      movementKey: sourceLineKey,
      type,
      occurredAt: new Date(),
      quantityDelta,
      valueDeltaBase: value,
      sourceLineKey,
      documentId,
      warehouseId,
      productId,
      lotId: lotId || null,
      transferLineId: transferLineId || null,
      adjustmentLineId: adjustmentLineId || null,
    },
  });

  return { position, movement, product };
}

export { prisma, ApiError };
