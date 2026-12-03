import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createSerial, getSerial, listSerials } from "./serialController.ts";
import { byId, listQuery, serialBody } from "./serialValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listSerials);
router.post("/", create, validate(serialBody), createSerial);
router.get("/:id", view, validate(byId), getSerial);

export default router;
