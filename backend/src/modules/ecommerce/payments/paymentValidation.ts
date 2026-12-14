import { z } from "zod";

export const initiatePaymentSchema = z.object({
  body: z.object({
    orderId: z.coerce.number().int().positive("Valid order ID is required"),
    provider: z.enum(["WAAFI", "EVC", "SOMTEL", "SOMNET"]).default("EVC"),
    phone: z.string().trim().min(7, "Valid phone/account number is required").max(32),
    accountNo: z.string().trim().max(32).optional(),
    description: z.string().trim().max(255).optional(),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const listPaymentsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    orderId: z.coerce.number().int().positive().optional(),
    provider: z.enum(["WAAFI", "EVC", "SOMTEL", "SOMNET"]).optional(),
    status: z.enum(["PENDING", "SUCCESS", "FAILED"]).optional(),
  }),
});

export const paymentIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
