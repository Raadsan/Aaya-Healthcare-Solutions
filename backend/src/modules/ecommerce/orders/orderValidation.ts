import { z } from "zod";
import { DELIVERY_METHODS, ORDER_SOURCES, PAYMENT_METHODS, RECORD_STATUSES } from "../../../shared/constants.ts";
import { formDecimal, formNumber, optionalText } from "../../../shared/formFields.ts";
import { idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listOrdersSchema = requestSchema({
  query: pagingQuery({
    status: z.enum(RECORD_STATUSES).optional(),
    customerId: z.coerce.number().int().positive().optional(),
  }),
});

export const orderIdSchema = requestSchema({ params: idParam });

export const placeOrderSchema = requestSchema({
  body: z.object({
    addressId: formNumber({ min: 1 }),
    note: optionalText(2000),
    deliveryMethod: z.enum(DELIVERY_METHODS).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    payerPhone: optionalText(32),
    zoneId: formNumber({ min: 1 }),
    itemIds: z.array(z.coerce.number().int().positive()).optional(),
    source: z.enum(ORDER_SOURCES).optional(),
    requestId: formNumber({ min: 1 }),
    discountCode: optionalText(40),
  }),
});

export const createStaffOrderSchema = requestSchema({
  body: z
    .object({
      customerId: formNumber({ min: 1 }),
      addressId: formNumber({ min: 1 }),
      source: z.enum(ORDER_SOURCES).optional(),
      requestId: formNumber({ min: 1 }),
      paymentMethod: z.enum(PAYMENT_METHODS),
      amount: formDecimal({ min: 0 }),
      note: optionalText(2000),
      items: z
        .array(
          z.object({
            productId: formNumber({ min: 1, required: true }),
            variantId: formNumber({ min: 1 }),
            quantity: formNumber({ min: 1, required: true }),
          }),
        )
        .optional()
        .default([]),
    })
    .superRefine((value, ctx) => {
      if ((value.source || "other") !== "customer_request" && !value.items?.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Add at least one product", path: ["items"] });
      }
      if (value.source === "customer_request" && !value.requestId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose the accepted customer request", path: ["requestId"] });
      }
    }),
});

export const rateOrderSchema = requestSchema({
  body: z.object({
    rating: formNumber({ min: 1, max: 5, required: true }),
    comment: optionalText(2000),
  }),
  params: idParam,
});

export const updateOrderStatusSchema = requestSchema({
  body: z.object({
    status: z.enum(RECORD_STATUSES),
    note: optionalText(2000),
    driverId: formNumber({ min: 1 }),
    recipientName: optionalText(128),
    recipientPhone: optionalText(32),
    deliveryAddress: optionalText(500),
  }),
  params: idParam,
});

export const recordPaymentSchema = requestSchema({
  body: z.object({
    amount: formDecimal({ min: 0.01, required: true }),
    method: z.enum(PAYMENT_METHODS),
    note: optionalText(500),
  }),
  params: idParam,
});
