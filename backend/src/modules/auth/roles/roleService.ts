import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";

const roleSelect = {
  id: true,
  name: true,
  description: true,
  isSystem: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { user: true, roleMenuAccess: true },
  },
};

function mapRole(role) {
  const { _count, ...safeRole } = role;
  return {
    ...safeRole,
    usersCount: _count?.user ?? 0,
    permissionsCount: _count?.roleMenuAccess ?? 0,
  };
}

export async function listRoles(query) {
  const search = query.search?.trim();
  const where = {
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(search
      ? {
          OR: [{ name: { contains: search } }, { description: { contains: search } }],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.role.findMany({
      where,
      select: roleSelect,
      orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.role.count({ where }),
  ]);

  return {
    items: rows.map(mapRole),
    meta: buildMeta(query.page, query.limit, total),
  };
}

export async function getRole(id) {
  const role = await prisma.role.findUnique({
    where: { id },
    select: roleSelect,
  });
  if (!role) {
    throw new ApiError(404, "Role not found");
  }
  return mapRole(role);
}

export async function createRole(body) {
  const role = await prisma.role.create({
    data: {
      name: body.name,
      description: body.description ?? null,
      isActive: body.isActive ?? true,
      isSystem: false,
    },
    select: roleSelect,
  });
  return mapRole(role);
}

export async function updateRole(id, body) {
  const existing = await prisma.role.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Role not found");
  }
  if (existing.isSystem && body.isActive === false) {
    throw new ApiError(400, "System roles cannot be deactivated");
  }

  const role = await prisma.role.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    select: roleSelect,
  });
  return mapRole(role);
}

export async function deleteRole(id) {
  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { user: true } } },
  });
  if (!role) {
    throw new ApiError(404, "Role not found");
  }
  if (role.isSystem) {
    throw new ApiError(400, "System roles cannot be deleted");
  }
  if (role._count.user > 0) {
    throw new ApiError(409, "Role is assigned to users and cannot be deleted");
  }

  await prisma.role.delete({ where: { id } });
}
