import { z } from "zod";
import { pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formNumber } from "../../../shared/formFields.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    productId: z.coerce.number().int().positive().optional(),
  }),
});

export const lotBody = requestSchema({
  body: z.object({
    productId: formNumber({ min: 1, required: true }),
    lotNumber: z.string().trim().min(1).max(64),
    manufacturedAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
  }),
});
