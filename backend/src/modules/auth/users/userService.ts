import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../../../shared/constants.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { hashPassword } from "../../../shared/password.ts";
import { publicUserSelect } from "../../../shared/userSelect.ts";
import { createCustomerForUser } from "../../ecommerce/customers/customerProfile.ts";
import { removeStoredImage } from "../../../utils/image.ts";

async function assertRoleCanBeAssigned(roleId) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) {
    throw new ApiError(400, "Role not found");
  }
  if (!role.isActive) {
    throw new ApiError(400, "Cannot assign an inactive role");
  }
  return role;
}

export async function listUsers(query) {
  const search = query.search?.trim();
  const where = {
    ...(query.roleId ? { roleId: query.roleId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: publicUserSelect,
      orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: buildMeta(query.page, query.limit, total) };
}

export async function getUser(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return user;
}

export async function createUser(body) {
  const role = await assertRoleCanBeAssigned(body.roleId);
  const password = await hashPassword(body.password);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        fullName: body.fullName,
        email: body.email,
        password,
        phone: body.phone ?? null,
        profileImage: body.profileImage ?? null,
        roleId: body.roleId,
        isActive: body.isActive ?? true,
        isVerified: body.isVerified ?? true,
      },
      select: publicUserSelect,
    });

    if (role.name === CUSTOMER_ROLE) {
      await createCustomerForUser(user, tx);
    }

    return user;
  });
}

export async function updateUser(id, body, actor) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "User not found");
  }

  if (actor.id === id) {
    if (body.isActive === false) {
      throw new ApiError(400, "You cannot deactivate your own account");
    }
    if (body.roleId && body.roleId !== actor.roleId) {
      throw new ApiError(400, "You cannot change your own role");
    }
  }

  if (body.roleId) {
    await assertRoleCanBeAssigned(body.roleId);
  }

  const data: Record<string, any> = {};
  if (body.fullName !== undefined) data.fullName = body.fullName;
  if (body.email !== undefined) data.email = body.email;
  if (body.phone !== undefined) data.phone = body.phone;
  if (body.profileImage !== undefined) data.profileImage = body.profileImage;
  if (body.roleId !== undefined) data.roleId = body.roleId;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  if (body.isVerified !== undefined) data.isVerified = body.isVerified;
  if (body.password) data.password = await hashPassword(body.password);

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: publicUserSelect,
  });

  if (body.profileImage !== undefined && existing.profileImage && existing.profileImage !== updated.profileImage) {
    await removeStoredImage(existing.profileImage);
  }

  if (updated.role?.name === CUSTOMER_ROLE) {
    await createCustomerForUser(updated);
  }

  return updated;
}

export async function deleteUser(id, actorId) {
  if (actorId === id) {
    throw new ApiError(400, "You cannot delete your own account");
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.role.isSystem) {
    const remaining = await prisma.user.count({
      where: { roleId: user.roleId, id: { not: id }, isActive: true },
    });
    if (remaining === 0) {
      throw new ApiError(400, "The last active user of a system role cannot be deleted");
    }
  }

  await prisma.user.delete({ where: { id } });
  await removeStoredImage(user.profileImage);
}
