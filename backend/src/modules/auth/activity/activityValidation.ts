import { z } from "zod";
import { pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listActivitySchema = requestSchema({
  query: pagingQuery({
    module: z.string().trim().max(40).optional(),
    action: z.string().trim().max(40).optional(),
    from: z.string().trim().optional(),
    to: z.string().trim().optional(),
  }),
});
