import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { getRolePermissions, setRolePermissions } from "./rolePermissionController.ts";
import { rolePermissionParamsSchema, setRolePermissionsSchema } from "./rolePermissionValidation.ts";

const router = Router();

router.use(authenticate);

router.get(
  "/:roleId",
  requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.PERMISSIONS, "view"),
  validate(rolePermissionParamsSchema),
  getRolePermissions,
);
router.put(
  "/:roleId",
  requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.PERMISSIONS, "update"),
  validate(setRolePermissionsSchema),
  setRolePermissions,
);

export default router;
