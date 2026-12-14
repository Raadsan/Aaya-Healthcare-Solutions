import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as roleService from "./roleService.ts";

export const listRoles = asyncHandler(async (req, res) => {
  const result = await roleService.listRoles(validated(req).query);
  return sendSuccess(res, "Roles fetched", result.items, 200, result.meta);
});

export const getRole = asyncHandler(async (req, res) => {
  const role = await roleService.getRole(validated(req).params.id);
  return sendSuccess(res, "Role fetched", role);
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await roleService.createRole(validated(req).body);
  return sendSuccess(res, "Role created", role, 201);
});

export const updateRole = asyncHandler(async (req, res) => {
  const { params, body } = validated(req);
  const role = await roleService.updateRole(params.id, body);
  return sendSuccess(res, "Role updated", role);
});

export const deleteRole = asyncHandler(async (req, res) => {
  await roleService.deleteRole(validated(req).params.id);
  return sendSuccess(res, "Role deleted");
});
