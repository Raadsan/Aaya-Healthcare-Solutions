import { z } from "zod";
import { pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    warehouseId: z.coerce.number().int().positive().optional(),
    status: z.enum(["ACTIVE", "CONSUMED", "RELEASED", "EXPIRED"]).optional(),
  }),
});
