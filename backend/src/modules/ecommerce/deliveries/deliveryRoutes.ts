import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission, requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import {
  assignOrder,
  createDriver,
  deleteDriver,
  createZone,
  deleteZone,
  getSetup,
  listAssignments,
  listDrivers,
  quoteOptions,
  updateAssignmentStatus,
  updateDriver,
  updateSetup,
  updateZone,
} from "./deliveryController.ts";
import {
  assignOrderSchema,
  createDriverSchema,
  driverIdSchema,
  listAssignmentsSchema,
  createZoneSchema,
  deliveryOptionsSchema,
  listDriversSchema,
  updateAssignmentSchema,
  updateDeliverySetupSchema,
  updateDriverSchema,
  updateZoneSchema,
} from "./deliveryValidation.ts";

const router = Router();

router.use(authenticate);

router.get("/options", requireCustomer, validate(deliveryOptionsSchema), quoteOptions);
router.get("/setup", requireMenuPermission(MENU_KEYS.DELIVERIES, "view"), getSetup);
router.put("/setup", requireMenuPermission(MENU_KEYS.DELIVERIES, "update"), validate(updateDeliverySetupSchema), updateSetup);
router.post("/zones", requireMenuPermission(MENU_KEYS.DELIVERIES, "create"), validate(createZoneSchema), createZone);
router.put("/zones/:id", requireMenuPermission(MENU_KEYS.DELIVERIES, "update"), validate(updateZoneSchema), updateZone);
router.delete("/zones/:id", requireMenuPermission(MENU_KEYS.DELIVERIES, "delete"), validate(driverIdSchema), deleteZone);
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
