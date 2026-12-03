import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";

async function clearDefault(customerId, exceptId = null) {
  await prisma.address.updateMany({
    where: { customerId, ...(exceptId ? { id: { not: exceptId } } : {}) },
    data: { isDefault: false },
  });
}

export async function listAddresses(customerId) {
  return prisma.address.findMany({
    where: { customerId },
    orderBy: [{ isDefault: "desc" as const }, { id: "asc" as const }],
  });
}

export async function createAddress(customerId, body) {
  if (body.isDefault) await clearDefault(customerId);
  const existing = await prisma.address.count({ where: { customerId } });
  return prisma.address.create({
    data: {
      customerId,
      name: body.name,
      city: body.city ?? null,
      district: body.district,
      street: body.street,
      phone: body.phone,
      isDefault: body.isDefault ?? existing === 0,
    },
  });
}

export async function updateAddress(customerId, id, body) {
  const existing = await prisma.address.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Address not found");
  if (body.isDefault) await clearDefault(customerId, id);

  return prisma.address.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.city !== undefined ? { city: body.city } : {}),
      ...(body.district !== undefined ? { district: body.district } : {}),
      ...(body.street !== undefined ? { street: body.street } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.isDefault !== undefined ? { isDefault: body.isDefault } : {}),
    },
  });
}

export async function deleteAddress(customerId, id) {
  const existing = await prisma.address.findFirst({ where: { id, customerId } });
  if (!existing) throw new ApiError(404, "Address not found");
  await prisma.address.delete({ where: { id } });
  if (existing.isDefault) {
    const next = await prisma.address.findFirst({ where: { customerId }, orderBy: { id: "asc" as const } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}
