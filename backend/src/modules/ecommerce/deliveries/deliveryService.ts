import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { DELIVERY_ROLE } from "../../../shared/constants.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { publishOrder } from "../realtime/orderEvents.ts";

const driverInclude = {
  user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true, role: { select: { id: true, name: true } } } },
};

function isDeliveryRole(actor) {
  return actor?.role?.name === DELIVERY_ROLE;
}

async function ownDriver(userId) {
  const driver = await prisma.delivery_driver.findUnique({ where: { userId } });
  if (!driver || driver.status !== "active") throw new ApiError(403, "Delivery profile required");
  return driver;
}

export async function listDrivers(query) {
  const where = {
    ...(query.isAvailable !== undefined ? { isAvailable: query.isAvailable } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { plateNumber: { contains: query.search } },
            { city: { contains: query.search } },
            { user: { fullName: { contains: query.search } } },
            { user: { email: { contains: query.search } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.delivery_driver.findMany({
      where,
      include: driverInclude,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.delivery_driver.count({ where }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function createDriver(body) {
  const user = await prisma.user.findUnique({ where: { id: body.userId }, include: { role: true } });
  if (!user) throw new ApiError(400, "User not found");
  if (user.role?.name !== DELIVERY_ROLE) throw new ApiError(400, "User must have the Delivery role");
  const existing = await prisma.delivery_driver.findUnique({ where: { userId: user.id } });
  if (existing) throw new ApiError(409, "This user already has a delivery profile");

  return prisma.delivery_driver.create({
    data: {
      userId: user.id,
      vehicleType: body.vehicleType,
      plateNumber: body.plateNumber ?? null,
      city: body.city ?? null,
      notes: body.notes ?? null,
      isAvailable: body.isAvailable ?? true,
      status: body.status ?? "active",
    },
    include: driverInclude,
  });
}

export async function updateDriver(id, body) {
  const existing = await prisma.delivery_driver.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Delivery profile not found");
  return prisma.delivery_driver.update({
    where: { id },
    data: {
      ...(body.vehicleType !== undefined ? { vehicleType: body.vehicleType } : {}),
      ...(body.plateNumber !== undefined ? { plateNumber: body.plateNumber } : {}),
      ...(body.city !== undefined ? { city: body.city } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.isAvailable !== undefined ? { isAvailable: body.isAvailable } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
    },
    include: driverInclude,
  });
}

export async function deleteDriver(id) {
  const existing = await prisma.delivery_driver.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Delivery profile not found");
  const assigned = await prisma.delivery_assignment.count({
    where: { driverId: id, status: { notIn: ["delivered", "failed"] } },
  });
  if (assigned > 0) throw new ApiError(400, "Driver has an open delivery and cannot be deleted");
  await prisma.delivery_driver.delete({ where: { id } });
}

const assignmentInclude = {
  driver: { include: driverInclude },
  order: { select: { id: true, orderNumber: true, status: true, total: true, customerId: true, customer: { select: { id: true, name: true, phone: true } } } },
};

export async function listAssignments(query, actor) {
  const driver = isDeliveryRole(actor) ? await ownDriver(actor.userId) : null;
  const where = {
    ...(driver ? { driverId: driver.id } : {}),
    ...(query.driverId && !driver ? { driverId: query.driverId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.delivery_assignment.findMany({
      where,
      include: assignmentInclude,
      orderBy: { assignedAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.delivery_assignment.count({ where }),
  ]);
  return { items, meta: buildMeta(query.page, query.limit, total) };
}

function orderStatusForDelivery(status) {
  if (status === "delivered") return "confirm";
  if (status === "failed") return null;
  return "process";
}

export async function assignOrder(body, actor) {
  const order = await prisma.order.findUnique({ where: { id: body.orderId } });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "reject") throw new ApiError(400, "A rejected order cannot be assigned");
  const driver = await prisma.delivery_driver.findUnique({ where: { id: body.driverId }, include: driverInclude });
  if (!driver || driver.status !== "active") throw new ApiError(400, "Delivery driver is not available");

  const assignment = await prisma.delivery_assignment.upsert({
    where: { orderId: order.id },
    create: {
      orderId: order.id,
      driverId: driver.id,
      assignedBy: actor.userId,
      notes: body.notes ?? null,
      scheduledPickupAt: body.scheduledPickupAt ?? null,
      status: "assigned",
    },
    update: {
      driverId: driver.id,
      assignedBy: actor.userId,
      notes: body.notes ?? null,
      scheduledPickupAt: body.scheduledPickupAt ?? null,
      status: "assigned",
      failureReason: null,
    },
    include: assignmentInclude,
  });

  if (order.status === "pending") {
    await prisma.order.update({ where: { id: order.id }, data: { status: "process" } });
  }
  const updated = await prisma.order.findUnique({ where: { id: order.id } });
  await publishOrder("order:updated", updated, { actorUserId: actor.userId, alsoNotifyUserIds: [driver.userId] });
  return assignment;
}

export async function updateAssignmentStatus(id, body, actor) {
  const existing = await prisma.delivery_assignment.findUnique({
    where: { id },
    include: { driver: true, order: true },
  });
  if (!existing) throw new ApiError(404, "Delivery assignment not found");
  if (isDeliveryRole(actor) && existing.driver.userId !== actor.userId) {
    throw new ApiError(403, "You can update only your own delivery");
  }
  if (body.status === "failed" && !body.failureReason) {
    throw new ApiError(400, "A failure reason is required");
  }

  const now = new Date();
  await prisma.delivery_assignment.update({
    where: { id },
    data: {
      status: body.status,
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.failureReason !== undefined ? { failureReason: body.failureReason } : {}),
      ...(body.status === "picked_up" ? { pickedUpAt: now } : {}),
      ...(body.status === "delivered" ? { deliveredAt: now } : {}),
    },
  });

  const nextStatus = orderStatusForDelivery(body.status);
  if (nextStatus && existing.order.status !== "reject" && existing.order.status !== nextStatus) {
    await prisma.order.update({ where: { id: existing.orderId }, data: { status: nextStatus } });
  }
  if (body.status === "delivered" || body.status === "failed") {
    await prisma.delivery_driver.update({ where: { id: existing.driverId }, data: { isAvailable: true } });
  } else {
    await prisma.delivery_driver.update({ where: { id: existing.driverId }, data: { isAvailable: false } });
  }

  const updated = await prisma.order.findUnique({ where: { id: existing.orderId } });
  await publishOrder("order:updated", updated, {
    actorUserId: actor.userId,
    alsoNotifyUserIds: [existing.driver.userId],
  });
  return prisma.delivery_assignment.findUnique({ where: { id }, include: assignmentInclude });
}
