import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission, requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { uploadSingle } from "../../../utils/multer.ts";
import { readSettings, saveSettings } from "./settingController.ts";
import { updateSettingsSchema } from "./settingValidation.ts";

const router = Router();

router.get("/", readSettings);
router.put(
  "/",
  authenticate,
  requireSubmenuPermission(MENU_KEYS.CONFIG, MENU_KEYS.SETTINGS, "update"),
  uploadSingle("logo"),
  validate(updateSettingsSchema),
  saveSettings,
);
router.put(
  "/receipt",
  authenticate,
  requireMenuPermission(MENU_KEYS.RECEIPTS, "update"),
  uploadSingle("logo"),
  validate(updateSettingsSchema),
  saveSettings,
);

export default router;
