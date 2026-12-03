import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../../../shared/constants.ts";
import { comparePassword, hashPassword } from "../../../shared/password.ts";
import { signAccessToken } from "../../../shared/token.ts";
import { publicUserSelect, toPublicUser } from "../../../shared/userSelect.ts";
import { createCustomerForUser, toPublicCustomer } from "../../ecommerce/customers/customerProfile.ts";
import { getRolePermissionTree } from "../role-permissions/rolePermissionService.ts";
import { removeStoredImage } from "../../../utils/image.ts";

async function customerForUser(userId) {
  const customer = await prisma.customers.findUnique({ where: { userId } });
  return toPublicCustomer(customer);
}

export async function register(body) {
  const role = await prisma.role.findUnique({ where: { name: CUSTOMER_ROLE } });
  if (!role || !role.isActive) {
    throw new ApiError(500, "Customer role is not configured");
  }

  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) {
    throw new ApiError(409, "Email is already registered");
  }

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        fullName: body.fullName,
        email: body.email,
        password: await hashPassword(body.password),
        phone: body.phone ?? null,
        roleId: role.id,
        isActive: true,
        isVerified: true,
      },
      include: { role: true },
    });
    const customer = await createCustomerForUser(user, tx);
    return { user, customer };
  });

  return {
    token: signAccessToken({ sub: result.user.id, roleId: result.user.roleId }),
    user: toPublicUser(result.user),
    customerId: result.customer.id,
    customer: toPublicCustomer(result.customer),
  };
}

export async function login(body) {
  const user = await prisma.user.findUnique({
    where: { email: body.email },
    include: { role: true },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await comparePassword(body.password, user.password);
  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive");
  }
  if (!user.isVerified) {
    throw new ApiError(403, "Account is not verified");
  }
  if (!user.role?.isActive) {
    throw new ApiError(403, "Role is inactive");
  }

  const loggedInAt = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: loggedInAt },
  });

  const token = signAccessToken({ sub: user.id, roleId: user.roleId });
  const customer = await customerForUser(user.id);

  const { logActivity } = await import("../../../shared/activityLog.js");
  await logActivity(user, {
    action: "LOGIN",
    description: `${user.fullName} logged into the system.`,
    module: "auth",
    entityType: "user",
    entityId: user.id,
  });

  return {
    token,
    user: toPublicUser({ ...user, lastLoginAt: loggedInAt }),
    customerId: customer?.id ?? null,
    customer,
  };
}

export async function getProfile(user) {
  const permissions = await getRolePermissionTree(user.roleId, {
    viewOnly: true,
    activeOnly: true,
  });

  const customer = await customerForUser(user.id);

  return {
    user,
    customerId: customer?.id ?? null,
    customer,
    menus: permissions.menus,
  };
}

export async function changePassword(userId, body) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(401, "Account is inactive or no longer exists");
  }

  const passwordMatches = await comparePassword(body.currentPassword, user.password);
  if (!passwordMatches) {
    throw new ApiError(400, "Current password is incorrect");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { password: await hashPassword(body.newPassword) },
  });
}

export async function updateProfile(userId, body) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    throw new ApiError(404, "User not found");
  }

  const data: Record<string, any> = {};
  if (body.fullName !== undefined) data.fullName = body.fullName;
  if (body.phone !== undefined) data.phone = body.phone;
  if (body.profileImage !== undefined) data.profileImage = body.profileImage;

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: publicUserSelect,
  });

  if (body.profileImage !== undefined && existing.profileImage && existing.profileImage !== updated.profileImage) {
    await removeStoredImage(existing.profileImage);
  }

  const customer = await prisma.customers.findUnique({ where: { userId } });
  if (customer) {
    const customerData: Record<string, any> = {};
    if (body.fullName !== undefined) customerData.name = body.fullName;
    if (body.phone !== undefined) customerData.phone = body.phone;
    if (body.profileImage !== undefined) customerData.imageUrl = body.profileImage;
    if (Object.keys(customerData).length > 0) {
      await prisma.customers.update({
        where: { id: customer.id },
        data: customerData,
      });
    }
  }

  return toPublicUser(updated);
}
