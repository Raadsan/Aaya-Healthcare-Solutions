import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as rolePermissionService from "./rolePermissionService.ts";

export const getRolePermissions = asyncHandler(async (req, res) => {
  const result = await rolePermissionService.getRolePermissionTree(validated(req).params.roleId);
  return sendSuccess(res, "Role permissions fetched", result);
});

export const setRolePermissions = asyncHandler(async (req, res) => {
  const { params, body } = validated(req);
  const result = await rolePermissionService.setRolePermissions(params.roleId, body);
  return sendSuccess(res, "Role permissions updated", result);
});
