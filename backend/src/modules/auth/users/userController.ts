import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { authedUser, validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as userService from "./userService.ts";

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(validated(req).query);
  return sendSuccess(res, "Users fetched", result.items, 200, result.meta);
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUser(validated(req).params.id);
  return sendSuccess(res, "User fetched", user);
});

export const createUser = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...validated(req).body }, "profileImage", "profiles");
  const user = await userService.createUser(body);
  return sendSuccess(res, "User created", user, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...validated(req).body }, "profileImage", "profiles");
  const user = await userService.updateUser(validated(req).params.id, body, authedUser(req));
  return sendSuccess(res, "User updated", user);
});

export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(validated(req).params.id, authedUser(req).id);
  return sendSuccess(res, "User deleted");
});
