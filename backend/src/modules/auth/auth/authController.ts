import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { authedUser, validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as authService from "./authService.ts";
import * as passwordReset from "./passwordReset.ts";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(validated(req).body);
  return sendSuccess(res, "Registration successful", result, 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(validated(req).body);
  return sendSuccess(res, "Login successful", result);
});

export const me = asyncHandler(async (req, res) => {
  const result = await authService.getProfile(authedUser(req));
  return sendSuccess(res, "Profile fetched", result);
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(authedUser(req).id, validated(req).body);
  return sendSuccess(res, "Password changed");
});

export const updateProfile = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...validated(req).body }, "profileImage", "profiles");
  const user = await authService.updateProfile(authedUser(req).id, body);
  return sendSuccess(res, "Profile updated", user);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await passwordReset.requestPasswordReset(validated(req).body.email);
  return sendSuccess(res, "If this email is registered, a reset code has been sent");
});

export const verifyResetCode = asyncHandler(async (req, res) => {
  await passwordReset.verifyResetCode(validated(req).body.email, validated(req).body.code);
  return sendSuccess(res, "Code verified");
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, code, password } = validated(req).body;
  await passwordReset.resetPassword(email, code, password);
  return sendSuccess(res, "Password has been reset");
});

export const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.googleLogin(validated(req).body);
  return sendSuccess(res, "Google login successful", result);
});

export const appleLogin = asyncHandler(async (req, res) => {
  const result = await authService.appleLogin(validated(req).body);
  return sendSuccess(res, "Apple login successful", result);
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await authService.deleteAccount(authedUser(req).id);
  return sendSuccess(res, "Account deleted");
});
