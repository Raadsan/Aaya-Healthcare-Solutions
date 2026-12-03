import { z } from "zod";
import { pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formDecimal, formNumber, optionalText } from "../../../shared/formFields.ts";

const decimal = formDecimal({ min: -1000000000, max: 1000000000 });

export const listQuery = requestSchema({ query: pagingQuery() });

export const adjustmentBody = requestSchema({
  body: z.object({
    warehouseId: formNumber({ min: 1, required: true }),
    reason: z.string().trim().min(2).max(255),
    notes: optionalText(2000),
    productId: formNumber({ min: 1 }).optional(),
    quantityDelta: decimal.optional(),
    lotId: formNumber({ min: 1 }).optional(),
    lines: z
      .array(
        z.object({
          productId: formNumber({ min: 1 }),
          quantityDelta: decimal,
          lotId: formNumber({ min: 1 }).optional(),
        }),
      )
      .optional(),
  }),
});
