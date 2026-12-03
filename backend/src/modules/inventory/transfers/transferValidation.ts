import { z } from "zod";
import { pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formDecimal, formNumber, optionalText } from "../../../shared/formFields.ts";

const decimal = formDecimal({ min: -1000000000, max: 1000000000 });

export const listQuery = requestSchema({ query: pagingQuery() });

export const transferBody = requestSchema({
  body: z.object({
    sourceWarehouseId: formNumber({ min: 1, required: true }),
    destinationWarehouseId: formNumber({ min: 1, required: true }),
    notes: optionalText(2000),
    productId: formNumber({ min: 1 }).optional(),
    quantity: decimal.optional(),
    lotId: formNumber({ min: 1 }).optional(),
    lines: z
      .array(
        z.object({
          productId: formNumber({ min: 1 }),
          quantity: decimal,
          lotId: formNumber({ min: 1 }).optional(),
        }),
      )
      .optional(),
  }),
});
