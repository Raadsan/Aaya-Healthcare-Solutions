import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { attachCustomer, authenticate, requireCustomer } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { cancelOrder, createStaffOrder, getOrder, getReceipt, listDeliveryDrivers, listOrders, placeOrder, rateOrder, recordPayment, updateOrderStatus } from "./orderController.ts";
import { createStaffOrderSchema, listOrdersSchema, orderIdSchema, placeOrderSchema, rateOrderSchema, recordPaymentSchema, updateOrderStatusSchema } from "./orderValidation.ts";

const router = Router();

const viewOrders = requireMenuPermission(MENU_KEYS.ORDERS, "view", { allowCustomer: true });

router.use(authenticate, attachCustomer);
router.get("/", viewOrders, validate(listOrdersSchema), listOrders);
router.get("/delivery-drivers", requireMenuPermission(MENU_KEYS.ORDERS, "update"), listDeliveryDrivers);
router.post("/staff", requireMenuPermission(MENU_KEYS.ORDERS, "create"), validate(createStaffOrderSchema), createStaffOrder);
router.post("/", requireCustomer, validate(placeOrderSchema), placeOrder);
router.post("/:id/cancel", requireCustomer, validate(orderIdSchema), cancelOrder);
router.put("/:id/rating", requireCustomer, validate(rateOrderSchema), rateOrder);
router.put(
  "/:id/status",
  requireMenuPermission(MENU_KEYS.ORDERS, "update"),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
);
router.put(
  "/:id/payment",
  requireMenuPermission(MENU_KEYS.ORDERS, "update"),
  validate(recordPaymentSchema),
  recordPayment,
);
router.get("/:id/receipt", viewOrders, validate(orderIdSchema), getReceipt);
router.get("/:id", viewOrders, validate(orderIdSchema), getOrder);

export default router;
