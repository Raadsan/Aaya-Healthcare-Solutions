import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { createRole, deleteRole, getRole, listRoles, updateRole } from "./roleController.ts";
import { createRoleSchema, listRolesSchema, roleIdSchema, updateRoleSchema } from "./roleValidation.ts";

const router = Router();

router.use(authenticate);

const view = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.ROLES, "view");
const create = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.ROLES, "create");
const update = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.ROLES, "update");
const remove = requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.ROLES, "delete");

router.get("/", view, validate(listRolesSchema), listRoles);
router.post("/", create, validate(createRoleSchema), createRole);
router.get("/:id", view, validate(roleIdSchema), getRole);
router.put("/:id", update, validate(updateRoleSchema), updateRole);
router.delete("/:id", remove, validate(roleIdSchema), deleteRole);

export default router;
