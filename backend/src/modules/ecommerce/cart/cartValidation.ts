import { z } from "zod";
import { formNumber } from "../../../shared/formFields.ts";
import { idParam, requestSchema } from "../../../shared/schemas.ts";

export const cartSchema = requestSchema();

export const addCartItemSchema = requestSchema({
  body: z.object({
    productId: formNumber({ min: 1, required: true }),
    variantId: formNumber({ min: 1 }),
    quantity: formNumber({ min: 1, max: 999 }).default(1),
  }),
});

export const updateCartItemSchema = requestSchema({
  body: z.object({
    quantity: formNumber({ min: 1, max: 999, required: true }),
  }),
  params: idParam,
});

export const cartItemIdSchema = requestSchema({ params: idParam });
