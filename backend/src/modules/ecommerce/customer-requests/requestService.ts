import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { logActivity } from "../../../shared/activityLog.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { emitToCustomer } from "../realtime/socket.ts";
import { notifyUsers, usersWithMenu } from "../notifications/notificationService.ts";
import { removeStoredImage } from "../../../utils/image.ts";

const include = {
  customer: {
    select: {
      id: true,
      userId: true,
      name: true,
      email: true,
      phone: true,
      customerCode: true,
      user: { select: { id: true, fullName: true, phone: true } },
    },
  },
};

function parseImages(value, fallback) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      /* ignore */
    }
  }
  return fallback ? [fallback] : [];
}

function present(row) {
  if (!row) return row;
  const images = parseImages(row.images, row.imageUrl);
  return {
    ...row,
    images,
    customerName: row.customer?.user?.fullName || row.customer?.name || "",
    customerPhone: row.customer?.user?.phone || row.customer?.phone || "",
  };
}

export async function listRequests(query) {
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { notes: { contains: query.search } },
            { description: { contains: query.search } },
            { customer: { name: { contains: query.search } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.customerRequest.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.customerRequest.count({ where }),
  ]);
  return { items: items.map(present), meta: buildMeta(query.page, query.limit, total) };
}

export async function listMine(customerId) {
  const items = await prisma.customerRequest.findMany({
    where: { customerId },
    include,
    orderBy: { createdAt: "desc" as const },
  });
  return items.map(present);
}

export async function createRequest(customerId, body) {
  const images = parseImages(body.images, body.imageUrl);
  if (!images.length) {
    throw new ApiError(400, "At least one image is required");
  }
  if (!body.description?.trim()) {
    throw new ApiError(400, "Description is required");
  }

  const request = present(
    await prisma.customerRequest.create({
      data: {
        customerId,
        imageUrl: images[0],
        images: JSON.stringify(images),
        imageSource: body.imageSource || "upload",
        notes: body.notes ?? body.description,
        description: body.description.trim(),
        status: "pending",
      },
      include,
    }),
  );

  const staff = await usersWithMenu(MENU_KEYS.REQUESTS);
  await notifyUsers(
    staff.map((item) => item.id),
    {
      title: "Customer request",
      message: `${request.customerName || "A customer"} submitted a new request.`,
      type: "request",
      menuKey: MENU_KEYS.REQUESTS,
      entityType: "customerRequest",
      entityId: request.id,
    },
  );
  emitToCustomer(customerId, "request:updated", request);
  await logActivity(null, {
    action: "CREATED",
    description: `Customer request #${request.id} submitted.`,
    module: "ecommerce",
    entityType: "customerRequest",
    entityId: request.id,
  });
  return request;
}

export async function updateRequest(id, body, actor) {
  const existing = await prisma.customerRequest.findUnique({
    where: { id },
    include,
  });
  if (!existing) throw new ApiError(404, "Request not found");
  if (body.status === "reject" && !body.adminNote?.trim()) {
    throw new ApiError(400, "A reason is required when rejecting a request");
  }

  const updated = present(
    await prisma.customerRequest.update({
      where: { id },
      data: {
        status: body.status,
        ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
        respondedAt: body.status === "pending" ? null : existing.respondedAt ?? new Date(),
      },
      include,
    }),
  );

  const userId = existing.customer?.userId;
  const labels = {
    pending: "pending",
    reviewing: "under review",
    accept: "accepted",
    reject: "rejected",
  };
  const reason = body.status === "reject" && body.adminNote ? ` Reason: ${body.adminNote}` : "";
  if (userId && (body.status === "accept" || body.status === "reject")) {
    await notifyUsers([userId], {
      title: `Request ${labels[body.status] || body.status}`,
      message: `Your request is now ${labels[body.status] || body.status}.${reason}`,
      type: "request",
      menuKey: MENU_KEYS.REQUESTS,
      entityType: "customerRequest",
      entityId: updated.id,
    });
  }
  emitToCustomer(existing.customerId, "request:updated", updated);
  await logActivity(actor, {
    action: "UPDATED",
    description: `Customer request #${id} set to ${body.status}.`,
    module: "ecommerce",
    entityType: "customerRequest",
    entityId: id,
  });
  return updated;
}

export async function deleteRequest(customerId, id) {
  const existing = await prisma.customerRequest.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Request not found");
  if (existing.status !== "pending") {
    throw new ApiError(400, "Only a pending request can be deleted");
  }
  await prisma.customerRequest.delete({ where: { id } });
  const images = parseImages(existing.images, existing.imageUrl);
  for (const url of images) await removeStoredImage(url);
}
