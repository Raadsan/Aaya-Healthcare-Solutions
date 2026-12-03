import { z } from "zod";
import { formBoolean, optionalText } from "../../../shared/formFields.ts";
import { idParam, requestSchema } from "../../../shared/schemas.ts";

const addressFields = {
  name: z.string().trim().min(2).max(120),
  city: optionalText(128),
  district: z.string().trim().min(2).max(120),
  street: z.string().trim().min(2).max(180),
  phone: z.string().trim().min(5).max(32),
  isDefault: formBoolean,
};

export const listAddressesSchema = requestSchema();

export const addressIdSchema = requestSchema({ params: idParam });

export const createAddressSchema = requestSchema({
  body: z.object(addressFields),
});

export const updateAddressSchema = requestSchema({
  body: z
    .object({
      name: addressFields.name.optional(),
      city: addressFields.city,
      district: addressFields.district.optional(),
      street: addressFields.street.optional(),
      phone: addressFields.phone.optional(),
      isDefault: addressFields.isDefault,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});
