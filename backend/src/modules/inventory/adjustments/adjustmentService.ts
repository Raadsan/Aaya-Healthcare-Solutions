import { ApiError, TX, applyStockChange, ensureWarehouse, movementKey, nextNumber, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function createAdjustment(body) {
  const lines = body.lines?.length
    ? body.lines
    : body.productId && body.quantityDelta !== undefined
      ? [{ productId: body.productId, quantityDelta: body.quantityDelta, lotId: body.lotId }]
      : [];
  if (!lines.length) throw new ApiError(400, "Add at least one adjustment line");

  return prisma.$transaction(async (tx) => {
    await ensureWarehouse(tx, body.warehouseId);
    const draft = await tx.commerceDocument.create({
      data: { number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, kind: "STOCK_ADJUSTMENT", status: "DRAFT", notes: body.notes ?? null },
    });
    const document = await tx.commerceDocument.update({
      where: { id: draft.id },
      data: { number: nextNumber("STOCK_ADJUSTMENT", draft.id), status: "POSTED", postedAt: new Date() },
    });
    const adjustment = await tx.stockAdjustment.create({
      data: { reason: body.reason, documentId: document.id, warehouseId: body.warehouseId },
    });

    for (const [index, line] of lines.entries()) {
      const createdLine = await tx.stockAdjustmentLine.create({
        data: {
          adjustmentId: adjustment.id,
          productId: line.productId,
          quantityDelta: line.quantityDelta,
          valueDeltaBase: 0,
          lotId: line.lotId || null,
        },
      });
      await applyStockChange(tx, {
        warehouseId: body.warehouseId,
        productId: line.productId,
        lotId: line.lotId,
        quantityDelta: line.quantityDelta,
        type: "ADJUSTMENT",
        documentId: document.id,
        sourceLineKey: movementKey("ADJ", adjustment.id, createdLine.id || index + 1),
        adjustmentLineId: createdLine.id,
      });
    }

    return tx.stockAdjustment.findUnique({
      where: { id: adjustment.id },
      include: {
        warehouse: true,
        document: true,
        stockAdjustmentLine_adjustment: { include: { product: { select: { id: true, name: true } } } },
      },
    });
  }, TX);
}

export async function listAdjustments(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const [rows, total] = await Promise.all([
    prisma.stockAdjustment.findMany({
      include: {
        warehouse: true,
        document: true,
        stockAdjustmentLine_adjustment: { include: { product: { select: { id: true, name: true } } } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.stockAdjustment.count(),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}
