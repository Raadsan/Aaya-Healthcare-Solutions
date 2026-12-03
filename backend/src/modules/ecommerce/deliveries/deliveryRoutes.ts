import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission, requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import {
  assignOrder,
  createDriver,
  deleteDriver,
  listAssignments,
  listDrivers,
  updateAssignmentStatus,
  updateDriver,
} from "./deliveryController.ts";
import {
  assignOrderSchema,
  createDriverSchema,
  driverIdSchema,
  listAssignmentsSchema,
  listDriversSchema,
  updateAssignmentSchema,
  updateDriverSchema,
} from "./deliveryValidation.ts";

const router = Router();

router.use(authenticate);
router.get(
  "/assignments",
  requireSubmenuPermission(MENU_KEYS.DELIVERIES, "deliveries-assignments", "view"),
  validate(listAssignmentsSchema),
  listAssignments,
);
router.put(
  "/assignments/:id/status",
  requireSubmenuPermission(MENU_KEYS.DELIVERIES, "deliveries-assignments", "update"),
  validate(updateAssignmentSchema),
  updateAssignmentStatus,
);

router.get("/", requireMenuPermission(MENU_KEYS.DELIVERIES, "view"), validate(listDriversSchema), listDrivers);
router.post("/", requireMenuPermission(MENU_KEYS.DELIVERIES, "create"), validate(createDriverSchema), createDriver);
router.post(
  "/assignments",
  requireSubmenuPermission(MENU_KEYS.DELIVERIES, "deliveries-assignments", "create"),
  validate(assignOrderSchema),
  assignOrder,
);
router.put("/:id", requireMenuPermission(MENU_KEYS.DELIVERIES, "update"), validate(updateDriverSchema), updateDriver);
router.delete("/:id", requireMenuPermission(MENU_KEYS.DELIVERIES, "delete"), validate(driverIdSchema), deleteDriver);

export default router;
