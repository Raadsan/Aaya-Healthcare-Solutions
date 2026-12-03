import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as roleService from "./roleService.ts";

export const listRoles = asyncHandler(async (req, res) => {
  const result = await roleService.listRoles(req.validated.query);
  return sendSuccess(res, "Roles fetched", result.items, 200, result.meta);
});

export const getRole = asyncHandler(async (req, res) => {
  const role = await roleService.getRole(req.validated.params.id);
  return sendSuccess(res, "Role fetched", role);
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await roleService.createRole(req.validated.body);
  return sendSuccess(res, "Role created", role, 201);
});

export const updateRole = asyncHandler(async (req, res) => {
  const role = await roleService.updateRole(req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Role updated", role);
});

export const deleteRole = asyncHandler(async (req, res) => {
  await roleService.deleteRole(req.validated.params.id);
  return sendSuccess(res, "Role deleted");
});
