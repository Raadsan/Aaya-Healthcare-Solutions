import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";

export function toPublicCustomer(customer) {
  if (!customer) return null;
  return {
    id: customer.id,
    userId: customer.userId ?? null,
    customerCode: customer.customerCode ?? null,
    name: customer.name,
    taxId: customer.taxId ?? null,
    email: customer.email ?? null,
    phone: customer.phone ?? null,
    city: customer.city ?? null,
    country: customer.country ?? null,
    imageUrl: customer.imageUrl ?? null,
    isActive: customer.isActive,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}

export async function createCustomerForUser(user: any, db: any = prisma) {
  const existing = await db.customers.findUnique({ where: { userId: user.id } });
  if (existing) return existing;

  if (user.email) {
    const byEmail = await db.customers.findUnique({ where: { email: user.email } });
    if (byEmail) {
      if (byEmail.userId && byEmail.userId !== user.id) {
        throw new ApiError(409, "A customer with this email already exists");
      }
      return db.customers.update({
        where: { id: byEmail.id },
        data: {
          userId: user.id,
          name: user.fullName || byEmail.name,
          phone: user.phone ?? byEmail.phone,
        },
      });
    }
  }

  const created = await db.customers.create({
    data: {
      userId: user.id,
      name: user.fullName,
      email: user.email ?? null,
      phone: user.phone ?? null,
      isActive: true,
    },
  });

  return db.customers.update({
    where: { id: created.id },
    data: { customerCode: `C${String(created.id).padStart(5, "0")}` },
  });
}
