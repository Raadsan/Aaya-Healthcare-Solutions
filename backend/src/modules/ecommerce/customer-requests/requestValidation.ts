import { z } from "zod";
import { IMAGE_SOURCES, REQUEST_STATUSES } from "../../../shared/constants.ts";
import { optionalText } from "../../../shared/formFields.ts";
import { idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listRequestsSchema = requestSchema({
  query: pagingQuery({
    status: z.enum(REQUEST_STATUSES).optional(),
  }),
});

export const requestIdSchema = requestSchema({ params: idParam });

export const createRequestSchema = requestSchema({
  body: z.object({
    imageUrl: z.string().trim().max(2048).optional(),
    imageSource: z.enum(["seen", "owned", "upload"]).optional(),
    notes: optionalText(5000),
    description: z.string().trim().min(3, "Description is required").max(5000),
  }),
});

export const updateRequestSchema = requestSchema({
  body: z.object({
    status: z.enum(REQUEST_STATUSES),
    adminNote: optionalText(5000),
  }).superRefine((value, ctx) => {
    if (value.status === "reject" && !value.adminNote) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A reason is required when rejecting a request",
        path: ["adminNote"],
      });
    }
  }),
  params: idParam,
});
