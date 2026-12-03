import { ApiError, TX, applyStockChange, ensureWarehouse, movementKey, nextNumber, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function createTransfer(body) {
  if (body.sourceWarehouseId === body.destinationWarehouseId) {
    throw new ApiError(400, "Source and destination warehouses must be different");
  }
  const lines = body.lines?.length
    ? body.lines
    : body.productId && body.quantity !== undefined
      ? [{ productId: body.productId, quantity: body.quantity, lotId: body.lotId }]
      : [];
  if (!lines.length) throw new ApiError(400, "Add at least one transfer line");

  return prisma.$transaction(async (tx) => {
    await ensureWarehouse(tx, body.sourceWarehouseId);
    await ensureWarehouse(tx, body.destinationWarehouseId);
    const draft = await tx.commerceDocument.create({
      data: { number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, kind: "STOCK_TRANSFER", status: "DRAFT", notes: body.notes ?? null },
    });
    const document = await tx.commerceDocument.update({
      where: { id: draft.id },
      data: { number: nextNumber("STOCK_TRANSFER", draft.id), status: "POSTED", postedAt: new Date() },
    });
    const transfer = await tx.stockTransfer.create({
      data: {
        documentId: document.id,
        sourceWarehouseId: body.sourceWarehouseId,
        destinationWarehouseId: body.destinationWarehouseId,
        dispatchedAt: new Date(),
        receivedAt: new Date(),
      },
    });

    for (const [index, line] of lines.entries()) {
      const position = await tx.inventoryPosition.findUnique({
        where: {
          warehouseId_productId: {
            warehouseId: body.sourceWarehouseId,
            productId: line.productId,
          },
        },
      });
      const available = Number(position?.quantityOnHand || 0) - Number(position?.quantityReserved || 0);
      if (!position || available <= 0) {
        throw new ApiError(400, "This product is not in the source warehouse");
      }
      if (available < Number(line.quantity)) {
        throw new ApiError(400, `Only ${available} available in the source warehouse`);
      }
      const createdLine = await tx.stockTransferLine.create({
        data: {
          transferId: transfer.id,
          productId: line.productId,
          quantity: line.quantity,
          receivedQuantity: line.quantity,
          lotId: line.lotId || null,
        },
      });
      await applyStockChange(tx, {
        warehouseId: body.sourceWarehouseId,
        productId: line.productId,
        lotId: line.lotId,
        quantityDelta: -Number(line.quantity),
        type: "TRANSFER_OUT",
        documentId: document.id,
        sourceLineKey: movementKey("TRN-OUT", transfer.id, createdLine.id || index + 1),
        transferLineId: createdLine.id,
      });
      await applyStockChange(tx, {
        warehouseId: body.destinationWarehouseId,
        productId: line.productId,
        lotId: line.lotId,
        quantityDelta: Number(line.quantity),
        type: "TRANSFER_IN",
        documentId: document.id,
        sourceLineKey: movementKey("TRN-IN", transfer.id, createdLine.id || index + 1),
        transferLineId: createdLine.id,
      });
    }

    return tx.stockTransfer.findUnique({
      where: { id: transfer.id },
      include: {
        sourceWarehouse: true,
        destinationWarehouse: true,
        document: true,
        stockTransferLine_transfer: { include: { product: { select: { id: true, name: true } } } },
      },
    });
  }, TX);
}

export async function listTransfers(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const [rows, total] = await Promise.all([
    prisma.stockTransfer.findMany({
      include: {
        sourceWarehouse: true,
        destinationWarehouse: true,
        document: true,
        stockTransferLine_transfer: { include: { product: { select: { id: true, name: true } } } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.stockTransfer.count(),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}
