import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission, requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { categoryReport, customerReport, dashboardReport, deliveryReport, discountReport, productReport, userReport } from "./reportController.ts";
import { reportQuerySchema } from "./reportValidation.ts";

const router = Router();

router.use(authenticate);
router.get("/dashboard", requireMenuPermission(MENU_KEYS.DASHBOARD, "view"), dashboardReport);
router.get("/discounts", discountReport);
router.get("/users", requireSubmenuPermission(MENU_KEYS.REPORTS, "reports-users", "view"), userReport);
router.get(
  "/customers",
  requireSubmenuPermission(MENU_KEYS.REPORTS, "reports-customers", "view"),
  validate(reportQuerySchema),
  customerReport,
);
router.get(
  "/products",
  requireSubmenuPermission(MENU_KEYS.REPORTS, "reports-products", "view"),
  validate(reportQuerySchema),
  productReport,
);
router.get(
  "/categories",
  requireSubmenuPermission(MENU_KEYS.REPORTS, "reports-products", "view"),
  validate(reportQuerySchema),
  categoryReport,
);
router.get(
  "/deliveries",
  requireSubmenuPermission(MENU_KEYS.REPORTS, "reports-deliveries", "view"),
  validate(reportQuerySchema),
  deliveryReport,
);

export default router;
