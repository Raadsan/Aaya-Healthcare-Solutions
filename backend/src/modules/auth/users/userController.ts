import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as userService from "./userService.ts";

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.validated.query);
  return sendSuccess(res, "Users fetched", result.items, 200, result.meta);
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUser(req.validated.params.id);
  return sendSuccess(res, "User fetched", user);
});

export const createUser = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "profileImage", "profiles");
  const user = await userService.createUser(body);
  return sendSuccess(res, "User created", user, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "profileImage", "profiles");
  const user = await userService.updateUser(req.validated.params.id, body, req.user);
  return sendSuccess(res, "User updated", user);
});

export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.validated.params.id, req.user.id);
  return sendSuccess(res, "User deleted");
});
