import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createCount, listCounts } from "./countController.ts";
import { countBody, listQuery } from "./countValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listCounts);
router.post("/", create, validate(countBody), createCount);

export default router;
