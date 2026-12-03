import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import {
  createMenu,
  createSubmenu,
  deleteMenu,
  deleteSubmenu,
  getMenu,
  listMenus,
  moveMenu,
  moveSubmenu,
  updateMenu,
  updateSubmenu,
} from "./menuController.ts";
import {
  createMenuSchema,
  createSubmenuSchema,
  listMenusSchema,
  menuIdSchema,
  moveMenuSchema,
  moveSubmenuSchema,
  submenuIdSchema,
  updateMenuSchema,
  updateSubmenuSchema,
} from "./menuValidation.ts";

const router = Router();

router.use(authenticate);

const view = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.MENUS, "view");
const create = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.MENUS, "create");
const update = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.MENUS, "update");
const remove = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.MENUS, "delete");

router.get("/", view, validate(listMenusSchema), listMenus);
router.post("/", create, uploadSingle("image"), keepCurrentBodyOnImage("imageUrl"), validate(createMenuSchema), createMenu);
router.get("/:id", view, validate(menuIdSchema), getMenu);
router.put(
  "/:id",
  update,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateMenuSchema),
  updateMenu,
);
router.patch("/:id/move", update, validate(moveMenuSchema), moveMenu);
router.delete("/:id", remove, validate(menuIdSchema), deleteMenu);

router.post("/:menuId/submenus", create, validate(createSubmenuSchema), createSubmenu);
router.patch("/:menuId/submenus/:id/move", update, validate(moveSubmenuSchema), moveSubmenu);
router.put("/:menuId/submenus/:id", update, validate(updateSubmenuSchema), updateSubmenu);
router.delete("/:menuId/submenus/:id", remove, validate(submenuIdSchema), deleteSubmenu);

export default router;
