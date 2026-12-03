import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as authService from "./authService.ts";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.validated.body);
  return sendSuccess(res, "Registration successful", result, 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.validated.body);
  return sendSuccess(res, "Login successful", result);
});

export const me = asyncHandler(async (req, res) => {
  const result = await authService.getProfile(req.user);
  return sendSuccess(res, "Profile fetched", result);
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.validated.body);
  return sendSuccess(res, "Password changed");
});

export const updateProfile = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "profileImage", "profiles");
  const user = await authService.updateProfile(req.user.id, body);
  return sendSuccess(res, "Profile updated", user);
});
