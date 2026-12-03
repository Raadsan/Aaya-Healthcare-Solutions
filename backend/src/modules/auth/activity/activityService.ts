import prisma from "../../../../db/prisma.ts";
import { buildMeta } from "../../../shared/pagination.ts";

export async function listActivity(query) {
  const where = {
    ...(query.module ? { module: query.module } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: new Date(query.from) } : {}),
            ...(query.to ? { lte: new Date(`${query.to}T23:59:59`) } : {}),
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { actorName: { contains: query.search } },
            { actorEmail: { contains: query.search } },
            { description: { contains: query.search } },
            { action: { contains: query.search } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return { items, meta: buildMeta(query.page, query.limit, total) };
}
