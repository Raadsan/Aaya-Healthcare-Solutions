import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { authedUser, validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as notificationService from "./notificationService.ts";

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications(authedUser(req).id, validated(req).query);
  return sendSuccess(res, "Notifications fetched", result.items, 200, result.meta);
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(authedUser(req).id, validated(req).params.id);
  return sendSuccess(res, "Notification marked as read", notification);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllRead(authedUser(req).id);
  return sendSuccess(res, "Notifications marked as read", result);
});

export const saveToken = asyncHandler(async (req, res) => {
  const { token, userId } = validated(req).body;
  const linked = userId ?? req.user?.id ?? null;
  const data = await notificationService.saveDeviceToken(token, linked);
  return sendSuccess(res, "Token saved successfully", data);
});
