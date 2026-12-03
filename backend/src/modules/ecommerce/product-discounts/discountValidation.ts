import { z } from "zod";
import { formBoolean, formDate, formDecimal, formNumber } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const discountFields = {
  productId: formNumber({ min: 1, required: true }),
  targetType: z.enum(["all", "individual"]).default("all"),
  customerId: formNumber(),
  percent: formDecimal({ min: 0.01, max: 100, required: true }),
  startAt: formDate({ required: true }),
  endAt: formDate({ required: true }),
  isActive: formBoolean,
};

export const listDiscountsSchema = requestSchema({
  query: pagingQuery({
    productId: z.coerce.number().int().positive().optional(),
    customerId: z.coerce.number().int().positive().optional(),
    current: booleanQuery,
  }),
});

export const discountIdSchema = requestSchema({ params: idParam });

export const createDiscountSchema = requestSchema({
  body: z.object(discountFields),
});

export const updateDiscountSchema = requestSchema({
  body: z
    .object({
      targetType: z.enum(["all", "individual"]).optional(),
      customerId: formNumber(),
      percent: formDecimal({ min: 0.01, max: 100 }),
      startAt: formDate(),
      endAt: formDate(),
      isActive: formBoolean,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});
