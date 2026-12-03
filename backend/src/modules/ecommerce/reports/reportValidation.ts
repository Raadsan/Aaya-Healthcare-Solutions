import { z } from "zod";
import { formDate } from "../../../shared/formFields.ts";
import { requestSchema } from "../../../shared/schemas.ts";

export const reportQuerySchema = requestSchema({
  query: z.object({
    from: formDate(),
    to: formDate(),
    limit: z.coerce.number().int().positive().max(50).default(10),
  }),
});
