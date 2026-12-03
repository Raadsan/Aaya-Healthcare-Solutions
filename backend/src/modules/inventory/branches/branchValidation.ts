import { z } from "zod";
import { requestSchema } from "../../../shared/schemas.ts";
import { formBoolean } from "../../../shared/formFields.ts";

export const branchBody = requestSchema({
  body: z.object({
    code: z.string().trim().min(1).max(32),
    name: z.string().trim().min(2).max(128),
    isActive: formBoolean,
  }),
});
