import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { removeStoredImage } from "../../../utils/image.ts";
import { toPublicCustomer } from "./customerProfile.ts";

async function withCode(customer) {
  if (customer.customerCode) return customer;
  return prisma.customers.update({
    where: { id: customer.id },
    data: { customerCode: `C${String(customer.id).padStart(5, "0")}` },
  });
}

async function assertUserLink(userId, customerId = null) {
  if (!userId) return;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(400, "User not found");
  const linked = await prisma.customers.findUnique({ where: { userId } });
  if (linked && linked.id !== customerId) {
    throw new ApiError(409, "This user is already linked to a customer");
  }
}

export async function listCustomers(query) {
  const search = query.search?.trim();
  const where = {
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { phone: { contains: search } },
            { customerCode: { contains: search } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.customers.findMany({
      where,
      orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.customers.count({ where }),
  ]);

  return { items: rows.map(toPublicCustomer), meta: buildMeta(query.page, query.limit, total) };
}

export async function getCustomer(id) {
  const customer = await prisma.customers.findUnique({
    where: { id },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" as const }, { id: "asc" as const }] },
      _count: { select: { orders: true, reviews: true, wishlistItems: true, requests: true } },
    },
  });
  if (!customer) throw new ApiError(404, "Customer not found");
  return { ...toPublicCustomer(customer), addresses: customer.addresses, counts: customer._count };
}

export async function createCustomer(body) {
  await assertUserLink(body.userId);
  if (body.email) {
    const existing = await prisma.customers.findUnique({ where: { email: body.email } });
    if (existing) throw new ApiError(409, "A customer with this email already exists");
  }

  const created = await prisma.customers.create({
    data: {
      name: body.name,
      taxId: body.taxId ?? null,
      email: body.email ?? null,
      phone: body.phone ?? null,
      city: body.city ?? null,
      country: body.country ?? null,
      imageUrl: body.imageUrl ?? null,
      isActive: body.isActive ?? true,
      userId: body.userId ?? null,
    },
  });
  return toPublicCustomer(await withCode(created));
}

export async function updateCustomer(id, body) {
  const existing = await prisma.customers.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Customer not found");
  if (body.userId) await assertUserLink(body.userId, id);

  const updated = await prisma.customers.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.taxId !== undefined ? { taxId: body.taxId } : {}),
      ...(body.email !== undefined ? { email: body.email } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.city !== undefined ? { city: body.city } : {}),
      ...(body.country !== undefined ? { country: body.country } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.userId !== undefined ? { userId: body.userId } : {}),
    },
  });

  if (body.imageUrl !== undefined && existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
    await removeStoredImage(existing.imageUrl);
  }

  return toPublicCustomer(updated);
}

export async function deleteCustomer(id) {
  const existing = await prisma.customers.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Customer not found");
  const orders = await prisma.order.count({ where: { customerId: id } });
  if (orders > 0) throw new ApiError(400, "Customer has orders and cannot be deleted");
  await prisma.customers.delete({ where: { id } });
  await removeStoredImage(existing.imageUrl);
}
