import { z } from "zod";
import { formBoolean, formDate, optionalText } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const adFields = {
  title: z.string().trim().min(2).max(160),
  imageUrl: z.string().trim().min(1).max(2048),
  url: optionalText(2048),
  startAt: formDate({ required: true }),
  endAt: formDate({ required: true }),
  isActive: formBoolean,
};

export const listAdsSchema = requestSchema({
  query: pagingQuery({ current: booleanQuery }),
});

export const adIdSchema = requestSchema({ params: idParam });

export const createAdSchema = requestSchema({
  body: z.object(adFields),
});

export const updateAdSchema = requestSchema({
  body: z
    .object({
      title: adFields.title.optional(),
      imageUrl: optionalText(2048),
      url: adFields.url,
      startAt: formDate(),
      endAt: formDate(),
      isActive: formBoolean,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});
