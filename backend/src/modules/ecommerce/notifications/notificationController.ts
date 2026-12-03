import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as notificationService from "./notificationService.ts";

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications(req.user.id, req.validated.query);
  return sendSuccess(res, "Notifications fetched", result.items, 200, result.meta);
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(req.user.id, req.validated.params.id);
  return sendSuccess(res, "Notification marked as read", notification);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllRead(req.user.id);
  return sendSuccess(res, "Notifications marked as read", result);
});
