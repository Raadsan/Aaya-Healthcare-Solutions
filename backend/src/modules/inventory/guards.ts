import { MENU_KEYS } from "../../shared/permissions.ts";
import { authenticate } from "../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../middleware/permissionMiddleware.ts";

export function withInventoryAuth(router) {
  router.use(authenticate);
  return {
    view: requireMenuPermission(MENU_KEYS.INVENTORY, "view"),
    create: requireMenuPermission(MENU_KEYS.INVENTORY, "create"),
    update: requireMenuPermission(MENU_KEYS.INVENTORY, "update"),
    remove: requireMenuPermission(MENU_KEYS.INVENTORY, "delete"),
  };
}
