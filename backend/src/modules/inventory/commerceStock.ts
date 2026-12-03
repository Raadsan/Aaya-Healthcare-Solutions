import { ApiError, applyStockChange, movementKey, nextNumber } from "./shared.ts";

const SELLABLE_WAREHOUSE = { isActive: true, isSellable: true, isTransit: false };
const FULFILLING = new Set(["process", "confirm"]);

export function isFulfilling(status) {
  return FULFILLING.has(status);
}

export async function availableQuantity(db, productId) {
  const positions = await db.inventoryPosition.findMany({
    where: { productId, warehouse: SELLABLE_WAREHOUSE },
    select: { quantityOnHand: true, quantityReserved: true },
  });
  return positions.reduce((sum, row) => {
    const available = Number(row.quantityOnHand) - Number(row.quantityReserved);
    return sum + Math.max(0, available);
  }, 0);
}

async function postDocument(tx, kind, notes) {
  const draft = await tx.commerceDocument.create({
    data: {
      number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind,
      status: "DRAFT",
      notes: notes ?? null,
    },
  });
  return tx.commerceDocument.update({
    where: { id: draft.id },
    data: { number: nextNumber(kind, draft.id), status: "POSTED", postedAt: new Date() },
  });
}

async function adjustVariant(tx, item, direction) {
  if (!item.variantId) return;
  const quantity = Number(item.quantity);
  const result = await tx.productVariant.updateMany({
    where: {
      id: item.variantId,
      ...(direction < 0 ? { stockQuantity: { gte: quantity } } : {}),
    },
    data: direction < 0
      ? { stockQuantity: { decrement: quantity } }
      : { stockQuantity: { increment: quantity } },
  });
  if (direction < 0 && result.count !== 1) {
    throw new ApiError(400, `Not enough stock for ${item.productName}`);
  }
}

async function allocateFromWarehouses(tx, productId, quantity) {
  const positions = await tx.inventoryPosition.findMany({
    where: { productId, warehouse: SELLABLE_WAREHOUSE },
  });
  const ranked = positions
    .map((row) => ({
      warehouseId: row.warehouseId,
      positionId: row.id,
      available: Number(row.quantityOnHand) - Number(row.quantityReserved),
    }))
    .filter((row) => row.available > 0)
    .sort((a, b) => b.available - a.available);

  let remaining = Number(quantity);
  const allocations = [];
  for (const row of ranked) {
    if (remaining <= 0) break;
    const take = Math.min(row.available, remaining);
    allocations.push({ warehouseId: row.warehouseId, positionId: row.positionId, quantity: take });
    remaining -= take;
  }
  return remaining > 0 ? null : allocations;
}

async function reservationsFor(tx, items, status) {
  const ids = items.map((item) => item.id).filter(Boolean);
  if (!ids.length) return [];
  return tx.stockReservation.findMany({
    where: { orderLineId: { in: ids }, status },
    include: { orderLine: true },
  });
}

async function reserveOne(tx, item) {
  const allocations = await allocateFromWarehouses(tx, item.productId, item.quantity);
  if (!allocations) throw new ApiError(400, `Not enough warehouse stock for ${item.productName}`);
  await adjustVariant(tx, item, -1);

  for (const allocation of allocations) {
    const position = await tx.inventoryPosition.update({
      where: { id: allocation.positionId },
      data: {
        quantityReserved: { increment: allocation.quantity },
        version: { increment: 1 },
      },
    });
    if (Number(position.quantityReserved) > Number(position.quantityOnHand)) {
      throw new ApiError(400, `Not enough warehouse stock for ${item.productName}`);
    }
    await tx.stockReservation.create({
      data: {
        orderLineId: item.id,
        warehouseId: allocation.warehouseId,
        baseQuantity: allocation.quantity,
        status: "ACTIVE",
      },
    });
  }
}

export async function reserveOrderItems(tx, items) {
  for (const item of items) {
    if (!item.productId) continue;
    await reserveOne(tx, item);
  }
}

export async function consumeOrderReservations(tx, order, items) {
  const reservations = await reservationsFor(tx, items, "ACTIVE");
  if (!reservations.length) return;

  const document = await postDocument(tx, "SALES_ORDER", order.orderNumber);
  for (const reservation of reservations) {
    const quantity = Number(reservation.baseQuantity);
    const productId = reservation.orderLine.productId;
    const unlocked = await tx.inventoryPosition.updateMany({
      where: {
        warehouseId: reservation.warehouseId,
        productId,
        quantityReserved: { gte: quantity },
      },
      data: {
        quantityReserved: { decrement: quantity },
        version: { increment: 1 },
      },
    });
    if (unlocked.count !== 1) {
      throw new ApiError(400, `Could not consume reservation for ${reservation.orderLine.productName}`);
    }
    await applyStockChange(tx, {
      warehouseId: reservation.warehouseId,
      productId,
      quantityDelta: -quantity,
      type: "SALE",
      documentId: document.id,
      sourceLineKey: movementKey("SAL", order.id, `${reservation.id}-${Date.now()}`),
    });
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "CONSUMED" },
    });
  }
}

export async function releaseActiveReservations(tx, items) {
  const reservations = await reservationsFor(tx, items, "ACTIVE");
  if (!reservations.length) return;

  const restored = new Set();
  for (const reservation of reservations) {
    const quantity = Number(reservation.baseQuantity);
    await tx.inventoryPosition.updateMany({
      where: {
        warehouseId: reservation.warehouseId,
        productId: reservation.orderLine.productId,
        quantityReserved: { gte: quantity },
      },
      data: {
        quantityReserved: { decrement: quantity },
        version: { increment: 1 },
      },
    });
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "RELEASED" },
    });
    restored.add(reservation.orderLineId);
  }

  for (const item of items) {
    if (item.variantId && restored.has(item.id)) await adjustVariant(tx, item, 1);
  }
}

export async function returnConsumedReservations(tx, order, items) {
  const reservations = await reservationsFor(tx, items, "CONSUMED");
  if (!reservations.length) return;

  const document = await postDocument(tx, "SALES_RETURN", order.orderNumber);
  const restored = new Set();
  for (const reservation of reservations) {
    const quantity = Number(reservation.baseQuantity);
    await applyStockChange(tx, {
      warehouseId: reservation.warehouseId,
      productId: reservation.orderLine.productId,
      quantityDelta: quantity,
      type: "CUSTOMER_RETURN",
      documentId: document.id,
      sourceLineKey: movementKey("SRN", order.id, `${reservation.id}-${Date.now()}`),
    });
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "RELEASED" },
    });
    restored.add(reservation.orderLineId);
  }

  for (const item of items) {
    if (item.variantId && restored.has(item.id)) await adjustVariant(tx, item, 1);
  }
}

export async function reopenConsumedToActive(tx, order, items) {
  const reservations = await reservationsFor(tx, items, "CONSUMED");
  if (!reservations.length) return;

  const document = await postDocument(tx, "SALES_RETURN", `${order.orderNumber} reopen`);
  for (const reservation of reservations) {
    const quantity = Number(reservation.baseQuantity);
    const productId = reservation.orderLine.productId;
    await applyStockChange(tx, {
      warehouseId: reservation.warehouseId,
      productId,
      quantityDelta: quantity,
      type: "CUSTOMER_RETURN",
      documentId: document.id,
      sourceLineKey: movementKey("SRN", order.id, `R${reservation.id}-${Date.now()}`),
    });
    const position = await tx.inventoryPosition.update({
      where: {
        warehouseId_productId: { warehouseId: reservation.warehouseId, productId },
      },
      data: {
        quantityReserved: { increment: quantity },
        version: { increment: 1 },
      },
    });
    if (Number(position.quantityReserved) > Number(position.quantityOnHand)) {
      throw new ApiError(400, `Not enough warehouse stock for ${reservation.orderLine.productName}`);
    }
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "ACTIVE" },
    });
  }
}

export async function applyOrderInventory(tx, order, fromStatus, toStatus) {
  const items = order.items || [];
  const wasFulfilling = isFulfilling(fromStatus);
  const willFulfill = isFulfilling(toStatus);
  const wasReject = fromStatus === "reject" || fromStatus === "return";
  const willReject = toStatus === "reject" || toStatus === "return";

  if (willReject && !wasReject) {
    if (wasFulfilling) await returnConsumedReservations(tx, order, items);
    else await releaseActiveReservations(tx, items);
    return;
  }

  if (wasReject && !willReject) {
    await reserveOrderItems(tx, items);
    if (willFulfill) await consumeOrderReservations(tx, order, items);
    return;
  }

  if (!wasFulfilling && willFulfill) {
    await consumeOrderReservations(tx, order, items);
    return;
  }

  if (wasFulfilling && !willFulfill && !willReject) {
    await reopenConsumedToActive(tx, order, items);
  }
}
