import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as menuService from "./menuService.ts";

export const listMenus = asyncHandler(async (req, res) => {
  const menus = await menuService.listMenus(validated(req).query);
  return sendSuccess(res, "Menus fetched", menus);
});

export const getMenu = asyncHandler(async (req, res) => {
  const menu = await menuService.getMenu(validated(req).params.id);
  return sendSuccess(res, "Menu fetched", menu);
});

export const createMenu = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...validated(req).body }, "imageUrl", "menus");
  const menu = await menuService.createMenu(body);
  return sendSuccess(res, "Menu created", menu, 201);
});

export const updateMenu = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...validated(req).body }, "imageUrl", "menus");
  const menu = await menuService.updateMenu(validated(req).params.id, body);
  return sendSuccess(res, "Menu updated", menu);
});

export const deleteMenu = asyncHandler(async (req, res) => {
  await menuService.deleteMenu(validated(req).params.id);
  return sendSuccess(res, "Menu deleted");
});

export const moveMenu = asyncHandler(async (req, res) => {
  const menu = await menuService.moveMenu(validated(req).params.id, validated(req).body.direction);
  return sendSuccess(res, "Menu order updated", menu);
});

export const createSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.createSubmenu(validated(req).params.menuId, validated(req).body);
  return sendSuccess(res, "Submenu created", submenu, 201);
});

export const updateSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.updateSubmenu(
    validated(req).params.menuId,
    validated(req).params.id,
    validated(req).body,
  );
  return sendSuccess(res, "Submenu updated", submenu);
});

export const deleteSubmenu = asyncHandler(async (req, res) => {
  await menuService.deleteSubmenu(validated(req).params.menuId, validated(req).params.id);
  return sendSuccess(res, "Submenu deleted");
});

export const moveSubmenu = asyncHandler(async (req, res) => {
  const submenu = await menuService.moveSubmenu(
    validated(req).params.menuId,
    validated(req).params.id,
    validated(req).body.direction,
  );
  return sendSuccess(res, "Submenu order updated", submenu);
});
