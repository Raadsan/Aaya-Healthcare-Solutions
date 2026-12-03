import prisma from "../../db/prisma.ts";

export async function logActivity(actor, data) {
  try {
    if (!prisma.activityLog?.create) return;
    const user = actor?.user || actor;
    await prisma.activityLog.create({
      data: {
        userId: user?.id ?? actor?.userId ?? null,
        actorName: user?.fullName || actor?.role?.name || "System",
        actorEmail: user?.email ?? null,
        action: String(data.action || "UPDATED").toUpperCase(),
        description: data.description || "",
        module: data.module || "config",
        entityType: data.entityType ?? null,
        entityId: data.entityId ?? null,
      },
    });
  } catch (error) {
    console.error("Activity log failed:", error.message);
  }
}
