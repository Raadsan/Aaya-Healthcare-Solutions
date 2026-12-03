import { ApiError, TX, applyStockChange, ensureWarehouse, movementKey, nextNumber, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function createCount(body) {
  const lines = body.lines?.length
    ? body.lines
    : body.productId && body.countedQuantity !== undefined
      ? [{ productId: body.productId, countedQuantity: body.countedQuantity, lotId: body.lotId }]
      : [];
  if (!lines.length) throw new ApiError(400, "Add at least one count line");

  return prisma.$transaction(async (tx) => {
    await ensureWarehouse(tx, body.warehouseId);
    const draft = await tx.commerceDocument.create({
      data: { number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, kind: "STOCK_COUNT", status: "DRAFT", notes: body.notes ?? null },
    });
    const document = await tx.commerceDocument.update({
      where: { id: draft.id },
      data: { number: nextNumber("STOCK_COUNT", draft.id), status: "POSTED", postedAt: new Date() },
    });
    const count = await tx.stockCount.create({
      data: { snapshotAt: new Date(), documentId: document.id, warehouseId: body.warehouseId },
    });

    let adjustment = null;
    for (const [index, line] of lines.entries()) {
      const position = await tx.inventoryPosition.findUnique({
        where: { warehouseId_productId: { warehouseId: body.warehouseId, productId: line.productId } },
      });
      const expected = Number(position?.quantityOnHand || 0);
      const reserved = Number(position?.quantityReserved || 0);
      const counted = Number(line.countedQuantity);
      if (counted < reserved) {
        throw new ApiError(400, `Counted quantity cannot be below reserved stock (${reserved})`);
      }
      await tx.stockCountLine.create({
        data: {
          countId: count.id,
          productId: line.productId,
          expectedQuantity: expected,
          countedQuantity: counted,
          lotId: line.lotId || null,
        },
      });

      const delta = counted - expected;
      if (delta === 0) continue;
      if (!adjustment) {
        const adjDraft = await tx.commerceDocument.create({
          data: {
            number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            kind: "STOCK_ADJUSTMENT",
            status: "DRAFT",
            notes: body.notes ?? `Stock count ${document.number}`,
          },
        });
        const adjDocument = await tx.commerceDocument.update({
          where: { id: adjDraft.id },
          data: { number: nextNumber("STOCK_ADJUSTMENT", adjDraft.id), status: "POSTED", postedAt: new Date() },
        });
        adjustment = await tx.stockAdjustment.create({
          data: {
            reason: "Stock count",
            documentId: adjDocument.id,
            warehouseId: body.warehouseId,
            stockCountId: count.id,
          },
        });
      }
      const createdLine = await tx.stockAdjustmentLine.create({
        data: {
          adjustmentId: adjustment.id,
          productId: line.productId,
          quantityDelta: delta,
          valueDeltaBase: 0,
          lotId: line.lotId || null,
        },
      });
      await applyStockChange(tx, {
        warehouseId: body.warehouseId,
        productId: line.productId,
        lotId: line.lotId,
        quantityDelta: delta,
        type: "ADJUSTMENT",
        documentId: adjustment.documentId,
        sourceLineKey: movementKey("CNT", count.id, createdLine.id || index + 1),
        adjustmentLineId: createdLine.id,
      });
    }

    return tx.stockCount.findUnique({
      where: { id: count.id },
      include: {
        warehouse: true,
        document: true,
        stockCountLine_count: { include: { product: { select: { id: true, name: true } } } },
      },
    });
  }, TX);
}

export async function listCounts(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const [rows, total] = await Promise.all([
    prisma.stockCount.findMany({
      include: {
        warehouse: true,
        document: true,
        stockCountLine_count: { include: { product: { select: { id: true, name: true } } } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.stockCount.count(),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}
