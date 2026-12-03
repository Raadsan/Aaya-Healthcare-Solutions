import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { listMovements } from "./stockController.ts";
import { listQuery } from "./stockValidation.ts";

const router = Router();
const { view } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listMovements);

export default router;
