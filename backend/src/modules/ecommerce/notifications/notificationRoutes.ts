import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { listNotifications, markAllRead, markRead } from "./notificationController.ts";
import { emptySchema, listNotificationsSchema, notificationIdSchema } from "./notificationValidation.ts";

const router = Router();

router.use(authenticate);
router.get("/", validate(listNotificationsSchema), listNotifications);
router.put("/read-all", validate(emptySchema), markAllRead);
router.put("/:id/read", validate(notificationIdSchema), markRead);

export default router;
