import { z } from "zod";
import { formBoolean, formDate, formNumber } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const windowFields = {
  productId: formNumber({ min: 1, required: true }),
  startAt: formDate({ required: true }),
  endAt: formDate({ required: true }),
  isActive: formBoolean,
};

export const listFeaturesSchema = requestSchema({
  query: pagingQuery({
    productId: z.coerce.number().int().positive().optional(),
    current: booleanQuery,
  }),
});

export const featureIdSchema = requestSchema({ params: idParam });

export const createFeatureSchema = requestSchema({
  body: z.object(windowFields),
});

export const updateFeatureSchema = requestSchema({
  body: z
    .object({
      startAt: formDate(),
      endAt: formDate(),
      isActive: formBoolean,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});
