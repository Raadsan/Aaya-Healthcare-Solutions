import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { listActivity } from "./activityController.ts";
import { listActivitySchema } from "./activityValidation.ts";

const router = Router();

router.use(authenticate, requireMenuPermission(MENU_KEYS.TRACKING, "view"));
router.get("/", validate(listActivitySchema), listActivity);

export default router;
