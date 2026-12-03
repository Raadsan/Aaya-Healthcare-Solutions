import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createAdjustment, listAdjustments } from "./adjustmentController.ts";
import { adjustmentBody, listQuery } from "./adjustmentValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listAdjustments);
router.post("/", create, validate(adjustmentBody), createAdjustment);

export default router;
