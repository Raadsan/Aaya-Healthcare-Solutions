import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { listNotifications, markAllRead, markRead, saveToken } from "./notificationController.ts";
import { emptySchema, listNotificationsSchema, notificationIdSchema, saveTokenSchema } from "./notificationValidation.ts";

const router = Router();

router.post("/save-token", validate(saveTokenSchema), saveToken);

router.use(authenticate);
router.get("/", validate(listNotificationsSchema), listNotifications);
router.put("/read-all", validate(emptySchema), markAllRead);
router.put("/:id/read", validate(notificationIdSchema), markRead);

export default router;
