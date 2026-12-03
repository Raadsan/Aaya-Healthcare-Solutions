import { z } from "zod";
import { formNumber } from "../../../shared/formFields.ts";
import { requestSchema } from "../../../shared/schemas.ts";

export const wishlistSchema = requestSchema();

export const addWishlistSchema = requestSchema({
  body: z.object({
    productId: formNumber({ min: 1, required: true }),
  }),
});

export const wishlistProductSchema = requestSchema({
  params: z.object({
    productId: z.coerce.number().int().positive(),
  }),
});
