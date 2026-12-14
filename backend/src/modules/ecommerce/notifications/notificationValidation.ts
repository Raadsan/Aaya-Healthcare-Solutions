import { z } from "zod";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listNotificationsSchema = requestSchema({
  query: pagingQuery({ isRead: booleanQuery }),
});

export const notificationIdSchema = requestSchema({ params: idParam });

export const emptySchema = requestSchema();

export const saveTokenSchema = requestSchema({
  body: z.object({
    token: z.string().trim().min(10).max(512),
    userId: z.coerce.number().int().positive().optional().nullable(),
  }),
});
