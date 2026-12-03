import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createLot, listLots } from "./lotController.ts";
import { listQuery, lotBody } from "./lotValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listLots);
router.post("/", create, validate(lotBody), createLot);

export default router;
