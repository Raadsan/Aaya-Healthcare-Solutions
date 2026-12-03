import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as menuService from "./menuService.ts";

export const listMenus = asyncHandler(async (req, res) => {
  const menus = await menuService.listMenus(req.validated.query);
  return sendSuccess(res, "Menus fetched", menus);
});

export const getMenu = asyncHandler(async (req, res) => {
  const menu = await menuService.getMenu(req.validated.params.id);
  return sendSuccess(res, "Menu fetched", menu);
});

export const createMenu = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "menus");
  const menu = await menuService.createMenu(body);
  return sendSuccess(res, "Menu created", menu, 201);
});

export const updateMenu = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "menus");
  const menu = await menuService.updateMenu(req.validated.params.id, body);
  return sendSuccess(res, "Menu updated", menu);
});

export const deleteMenu = asyncHandler(async (req, res) => {
  await menuService.deleteMenu(req.validated.params.id);
  return sendSuccess(res, "Menu deleted");
});

export const moveMenu = asyncHandler(async (req, res) => {
  const menu = await menuService.moveMenu(req.validated.params.id, req.validated.body.direction);
  return sendSuccess(res, "Menu order updated", menu);
});

export const createSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.createSubmenu(req.validated.params.menuId, req.validated.body);
  return sendSuccess(res, "Submenu created", submenu, 201);
});

export const updateSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.updateSubmenu(
    req.validated.params.menuId,
    req.validated.params.id,
    req.validated.body,
  );
  return sendSuccess(res, "Submenu updated", submenu);
});

export const deleteSubmenu = asyncHandler(async (req, res) => {
  await menuService.deleteSubmenu(req.validated.params.menuId, req.validated.params.id);
  return sendSuccess(res, "Submenu deleted");
});

export const moveSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.moveSubmenu(
    req.validated.params.menuId,
    req.validated.params.id,
    req.validated.body.direction,
  );
  return sendSuccess(res, "Submenu order updated", submenu);
});
