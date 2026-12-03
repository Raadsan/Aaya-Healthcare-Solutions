import { z } from "zod";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formDecimal, formNumber } from "../../../shared/formFields.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    warehouseId: z.coerce.number().int().positive().optional(),
    productId: z.coerce.number().int().positive().optional(),
    lowOnly: booleanQuery,
  }),
});

export const reorderBody = requestSchema({
  body: z.object({
    warehouseId: formNumber({ min: 1, required: true }),
    productId: formNumber({ min: 1, required: true }),
    minimumQuantity: formDecimal({ min: 0, required: true }),
    reorderQuantity: formDecimal({ min: 0, required: true }),
  }),
});

export const byId = requestSchema({ params: idParam });
