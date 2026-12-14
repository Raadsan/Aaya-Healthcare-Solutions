import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../../../shared/constants.ts";
import { sendPushToUsers } from "../../../shared/fcm.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { emitToUser } from "../realtime/socket.ts";

export async function customerUserIds() {
  const users = await prisma.user.findMany({
    where: { isActive: true, role: { name: CUSTOMER_ROLE, isActive: true } },
    select: { id: true },
  });
  return users.map((user) => user.id);
}

export async function usersWithMenu(menuKey) {
  return prisma.user.findMany({
    where: {
      isActive: true,
      role: {
        isActive: true,
        roleMenuAccess: {
          some: { canView: true, menu: { key: menuKey, isActive: true } },
        },
      },
    },
    select: { id: true },
  });
}

export async function notifyUsers(userIds, data) {
  const ids = [...new Set((userIds || []).filter((id) => Number.isInteger(id) && id > 0))] as number[];
  const created = [];
  for (const userId of ids) {
    const notification = await prisma.notification.create({
      data: {
        userId,
        title: data.title,
        message: data.message,
        type: data.type,
        menuKey: data.menuKey ?? null,
        entityType: data.entityType ?? null,
        entityId: data.entityId ?? null,
      },
    });
    created.push(notification);
    emitToUser(userId, "notification:new", notification);
  }
  sendPushToUsers(ids, {
    title: data.title,
    body: data.message,
    data: {
      type: String(data.type ?? "notification"),
      menuKey: String(data.menuKey ?? ""),
      entityType: String(data.entityType ?? ""),
      entityId: data.entityId != null ? String(data.entityId) : "",
    },
  }).catch((error) => console.error("FCM send failed", error));
  return created;
}

export async function listNotifications(userId, query) {
  const where = {
    userId,
    ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
  };
  const [items, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { items, meta: { ...buildMeta(query.page, query.limit, total), unread } };
}

export async function markRead(userId, id) {
  const existing = await prisma.notification.findFirst({ where: { id, userId } });
  if (!existing) throw new ApiError(404, "Notification not found");
  return prisma.notification.update({ where: { id }, data: { isRead: true } });
}

export { saveDeviceToken } from "../../../shared/fcm.ts";

export async function markAllRead(userId) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: result.count };
}
