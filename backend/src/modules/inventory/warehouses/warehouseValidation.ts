import { z } from "zod";
import { idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";
import { formBoolean, formNumber } from "../../../shared/formFields.ts";

export const listQuery = requestSchema({
  query: pagingQuery({
    warehouseId: z.coerce.number().int().positive().optional(),
    productId: z.coerce.number().int().positive().optional(),
    branchId: z.coerce.number().int().positive().optional(),
  }),
});

const warehouseFields = z.object({
  code: z.string().trim().min(1).max(32),
  name: z.string().trim().min(2).max(128),
  branchId: formNumber({ min: 1 }),
  isTransit: formBoolean,
  isSellable: formBoolean,
  isActive: formBoolean,
});

export const warehouseBody = requestSchema({ body: warehouseFields });
export const warehouseUpdate = requestSchema({ params: idParam, body: warehouseFields });
export const byId = requestSchema({ params: idParam });
