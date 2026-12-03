import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { createDiscount, deleteDiscount, getDiscount, listDiscounts, updateDiscount } from "./discountController.ts";
import {
  createDiscountSchema,
  discountIdSchema,
  listDiscountsSchema,
  updateDiscountSchema,
} from "./discountValidation.ts";

const router = Router();

const guard = (action) => requireSubmenuPermission(MENU_KEYS.PRODUCTS, "products-discounts", action);

router.use(authenticate);
router.get("/", guard("view"), validate(listDiscountsSchema), listDiscounts);
router.get("/:id", guard("view"), validate(discountIdSchema), getDiscount);
router.post("/", guard("create"), validate(createDiscountSchema), createDiscount);
router.put("/:id", guard("update"), validate(updateDiscountSchema), updateDiscount);
router.delete("/:id", guard("delete"), validate(discountIdSchema), deleteDiscount);

export default router;
