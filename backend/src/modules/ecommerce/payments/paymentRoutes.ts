import { Router } from "express";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import {
  getPayment,
  getProviders,
  initiatePayment,
  listPayments,
} from "./paymentController.ts";
import {
  initiatePaymentSchema,
  listPaymentsSchema,
  paymentIdSchema,
} from "./paymentValidation.ts";

const router = Router();

router.use(authenticate);

router.get("/providers", getProviders);
router.post("/pay", validate(initiatePaymentSchema), initiatePayment);
router.get("/", validate(listPaymentsSchema), listPayments);
router.get("/:id", validate(paymentIdSchema), getPayment);

export default router;
