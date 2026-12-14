import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../../../shared/constants.ts";
import { comparePassword, hashPassword } from "../../../shared/password.ts";
import { signAccessToken } from "../../../shared/token.ts";
import { publicUserSelect, toPublicUser } from "../../../shared/userSelect.ts";
import { createCustomerForUser, toPublicCustomer } from "../../ecommerce/customers/customerProfile.ts";
import { getRolePermissionTree } from "../role-permissions/rolePermissionService.ts";
import { removeStoredImage } from "../../../utils/image.ts";

/** Social ids / device tokens land after `prisma generate`. */
const db = prisma as any;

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

async function sessionForUser(user) {
  const loggedInAt = new Date();
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: loggedInAt } });
  const token = signAccessToken({ sub: user.id, roleId: user.roleId });
  const customer = await customerForUser(user.id);
  return {
    token,
    user: toPublicUser({ ...user, lastLoginAt: loggedInAt }),
    customerId: customer?.id ?? null,
    customer,
  };
}

async function findOrCreateCustomerUser({
  email,
  fullName,
  phone,
  profileImage,
  googleId,
  appleId,
}: {
  email: string;
  fullName?: string | null;
  phone?: string | null;
  profileImage?: string | null;
  googleId?: string | null;
  appleId?: string | null;
}) {
  const role = await prisma.role.findUnique({ where: { name: CUSTOMER_ROLE } });
  if (!role || !role.isActive) {
    throw new ApiError(500, "Customer role is not configured");
  }

  const normalized = email.toLowerCase();
  let user = await prisma.user.findUnique({
    where: { email: normalized },
    include: { role: true },
  });

  if (!user && appleId) {
    user = await db.user.findUnique({
      where: { appleId },
      include: { role: true },
    });
  }
  if (!user && googleId) {
    user = await db.user.findUnique({
      where: { googleId },
      include: { role: true },
    });
  }

  if (user) {
    if (!user.isActive) throw new ApiError(403, "Account is inactive");
    if (!user.role?.isActive) throw new ApiError(403, "Role is inactive");
    const data: Record<string, unknown> = {};
    if (!user.phone && phone) data.phone = phone;
    if (!user.profileImage && profileImage) data.profileImage = profileImage;
    if (!user.googleId && googleId) data.googleId = googleId;
    if (!user.appleId && appleId) data.appleId = appleId;
    if (fullName && (!user.fullName || user.fullName === user.email.split("@")[0])) data.fullName = fullName;
    if (Object.keys(data).length) {
      user = await prisma.user.update({
        where: { id: user.id },
        data,
        include: { role: true },
      });
    }
    await createCustomerForUser(user);
    return user;
  }

  const result = await prisma.$transaction(async (tx) => {
    const created = await (tx as any).user.create({
      data: {
        fullName: (fullName && fullName.trim()) || normalized.split("@")[0],
        email: normalized,
        password: await hashPassword(googleId || appleId || `${Date.now()}-${Math.random()}`),
        phone: phone || null,
        profileImage: profileImage || null,
        googleId: googleId || null,
        appleId: appleId || null,
        roleId: role.id,
        isActive: true,
        isVerified: true,
      },
      include: { role: true },
    });
    await createCustomerForUser(created, tx);
    return created;
  });
  return result;
}

export async function googleLogin(body) {
  if (!body.email) throw new ApiError(400, "Email is required");
  const user = await findOrCreateCustomerUser({
    email: body.email,
    fullName: body.name,
    phone: body.phone,
    profileImage: body.image,
    googleId: body.googleId,
  });
  return sessionForUser(user);
}

export async function appleLogin(body) {
  const email = body.email?.trim?.() ? String(body.email).toLowerCase() : "";
  if (!email && !body.appleId) throw new ApiError(400, "Email is required");
  if (!email) {
    const existing = await db.user.findUnique({
      where: { appleId: body.appleId },
      include: { role: true },
    });
    if (!existing) throw new ApiError(400, "Email is required");
    if (!existing.isActive) throw new ApiError(403, "Account is inactive");
    return sessionForUser(existing);
  }
  const user = await findOrCreateCustomerUser({
    email,
    fullName: body.name,
    phone: body.phone,
    appleId: body.appleId,
  });
  return sessionForUser(user);
}

export async function deleteAccount(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, "User not found");
  await db.deviceToken.deleteMany({ where: { userId } });
  await db.user.update({
    where: { id: userId },
    data: {
      isActive: false,
      email: `deleted-${userId}-${Date.now()}@deleted.local`,
      fullName: "Deleted user",
      phone: null,
      profileImage: null,
      googleId: null,
      appleId: null,
      password: await hashPassword(`${Date.now()}-${Math.random()}`),
    },
  });
}
