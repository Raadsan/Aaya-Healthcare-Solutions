import { prisma } from "../shared.ts";

export async function listBranches() {
  return prisma.branch.findMany({ orderBy: { name: "asc" as const } });
}

export async function createBranch(body) {
  return prisma.branch.create({
    data: {
      code: body.code,
      name: body.name,
      isActive: body.isActive ?? true,
    },
  });
}
