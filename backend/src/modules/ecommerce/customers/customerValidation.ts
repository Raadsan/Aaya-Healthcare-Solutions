import { z } from "zod";
import { formBoolean, formNumber, optionalText } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const customerFields = {
  name: z.string().trim().min(2).max(128),
  taxId: optionalText(64),
  email: z
    .preprocess(
      (value) => (value === "" ? null : value),
      z.string().trim().email("Enter a valid email").max(128).optional().nullable(),
    )
    .transform((value) => (typeof value === "string" ? value.toLowerCase() : value)),
  phone: optionalText(32),
  city: optionalText(128),
  country: optionalText(128),
  imageUrl: optionalText(2048),
  isActive: formBoolean,
  userId: formNumber({ min: 1 }),
};

export const listCustomersSchema = requestSchema({
  query: pagingQuery({ isActive: booleanQuery }),
});

export const customerIdSchema = requestSchema({ params: idParam });

export const createCustomerSchema = requestSchema({
  body: z.object(customerFields),
});

export const updateCustomerSchema = requestSchema({
  body: z
    .object({
      name: customerFields.name.optional(),
      taxId: customerFields.taxId,
      email: customerFields.email.optional(),
      phone: customerFields.phone,
      city: customerFields.city,
      country: customerFields.country,
      imageUrl: customerFields.imageUrl,
      isActive: customerFields.isActive,
      userId: customerFields.userId,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});
