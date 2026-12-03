import { z } from "zod";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

export const listNotificationsSchema = requestSchema({
  query: pagingQuery({ isRead: booleanQuery }),
});

export const notificationIdSchema = requestSchema({ params: idParam });

export const emptySchema = requestSchema();
