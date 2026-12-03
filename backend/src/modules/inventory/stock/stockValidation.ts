import { z } from "zod";
import { booleanQuery, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    warehouseId: z.coerce.number().int().positive().optional(),
    productId: z.coerce.number().int().positive().optional(),
    inStock: booleanQuery,
  }),
});
