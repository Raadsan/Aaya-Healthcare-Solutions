import prisma from "../../../../db/prisma.ts";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { notifyUsers, usersWithMenu } from "../notifications/notificationService.ts";
import { emitToCustomer, emitToUsers } from "./socket.ts";

const deliverySelect = {
  id: true,
  status: true,
  assignedAt: true,
  pickedUpAt: true,
  deliveredAt: true,
  failureReason: true,
  notes: true,
  driver: {
    select: {
      id: true,
      vehicleType: true,
      plateNumber: true,
      city: true,
      user: { select: { id: true, fullName: true, phone: true } },
    },
  },
};

export async function orderForRealtime(orderId) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      address: true,
      delivery: { select: deliverySelect },
      customer: { select: { id: true, userId: true, name: true, phone: true, customerCode: true } },
    },
  });
}

export async function publishOrder(event, order, options: Record<string, any> = {}) {
  try {
    const full = order?.customer ? order : await orderForRealtime(order.id);
    if (!full) return;
    const staff = await usersWithMenu(MENU_KEYS.ORDERS);
    const staffIds = staff.map((user) => user.id);
    const extraIds = options.alsoNotifyUserIds || [];
    const customerUserId = full.customer?.userId;
    const trackingStatus = full.delivery?.status || full.status;

    if (event === "order:created") {
      const staffNotify = staffIds.filter((id) => id && id !== options.actorUserId);
      await notifyUsers(staffNotify, {
        title: "New order",
        message: `${full.orderNumber} is now ${trackingStatus}`,
        type: event,
        menuKey: MENU_KEYS.ORDERS,
        entityType: "order",
        entityId: full.id,
      });
    } else if (customerUserId && customerUserId !== options.actorUserId) {
      await notifyUsers([customerUserId], {
        title: "Order update",
        message: `${full.orderNumber} is now ${trackingStatus}`,
        type: event,
        menuKey: MENU_KEYS.ORDERS,
        entityType: "order",
        entityId: full.id,
      });
    }

    const staffOnly = staffIds.filter((id) => id !== full.customer?.userId);
    const extras = extraIds.filter((id) => id && id !== full.customer?.userId && !staffOnly.includes(id));
    emitToCustomer(full.customerId, event, full);
    emitToUsers(staffOnly, event, full);
    emitToUsers(extras, event, full);
  } catch (error) {
    console.error("Order realtime failed:", error.message);
  }
}
