import { z } from "zod";
import { idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formNumber } from "../../../shared/formFields.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    productId: z.coerce.number().int().positive().optional(),
  }),
});

export const serialBody = requestSchema({
  body: z.object({
    productId: formNumber({ min: 1, required: true }),
    serialNumber: z.string().trim().min(1).max(128),
  }),
});

export const byId = requestSchema({ params: idParam });
