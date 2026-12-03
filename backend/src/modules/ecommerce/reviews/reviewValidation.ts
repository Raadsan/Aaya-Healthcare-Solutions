import { z } from "zod";
import { formBoolean, formNumber, optionalText } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const reviewFields = {
  productId: formNumber({ min: 1, required: true }),
  rating: formNumber({ min: 1, max: 5, required: true }),
  title: optionalText(160),
  comment: optionalText(5000),
};

export const listReviewsSchema = requestSchema({
  query: pagingQuery({
    productId: z.coerce.number().int().positive().optional(),
    isApproved: booleanQuery,
  }),
});

export const reviewIdSchema = requestSchema({ params: idParam });

export const createReviewSchema = requestSchema({
  body: z.object(reviewFields),
});

export const updateReviewSchema = requestSchema({
  body: z
    .object({
      rating: formNumber({ min: 1, max: 5 }),
      title: reviewFields.title,
      comment: reviewFields.comment,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});

export const approveReviewSchema = requestSchema({
  body: z.object({
    isApproved: formBoolean,
  }).refine((value) => value.isApproved !== undefined, { message: "isApproved is required" }),
  params: idParam,
});
