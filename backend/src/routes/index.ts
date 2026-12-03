import { Router } from "express";
import { MODULE_LABELS, MODULES } from "../config/index.ts";
import accountingModule from "../modules/accounting/index.ts";
import authModule from "../modules/auth/index.ts";
import ecommerceModule from "../modules/ecommerce/index.ts";
import inventoryModule from "../modules/inventory/index.ts";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "ok" });
});

router.get("/modules", (_req, res) => {
  res.json({
    success: true,
    message: "Modules fetched",
    data: Object.values(MODULES).map((key) => ({ key, label: MODULE_LABELS[key] })),
  });
});

router.use(authModule);
router.use(ecommerceModule);
router.use(inventoryModule);
router.use(accountingModule);

export default router;
