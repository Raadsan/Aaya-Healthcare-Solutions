import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createTransfer, listTransfers } from "./transferController.ts";
import { listQuery, transferBody } from "./transferValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listTransfers);
router.post("/", create, validate(transferBody), createTransfer);

export default router;
