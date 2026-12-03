import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { listReservations } from "./reservationController.ts";
import { listQuery } from "./reservationValidation.ts";

const router = Router();
const { view } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listReservations);

export default router;
