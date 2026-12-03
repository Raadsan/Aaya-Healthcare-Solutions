import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as rolePermissionService from "./rolePermissionService.ts";

export const getRolePermissions = asyncHandler(async (req, res) => {
  const result = await rolePermissionService.getRolePermissionTree(req.validated.params.roleId);
  return sendSuccess(res, "Role permissions fetched", result);
});

export const setRolePermissions = asyncHandler(async (req, res) => {
  const result = await rolePermissionService.setRolePermissions(
    req.validated.params.roleId,
    req.validated.body,
  );
  return sendSuccess(res, "Role permissions updated", result);
});
