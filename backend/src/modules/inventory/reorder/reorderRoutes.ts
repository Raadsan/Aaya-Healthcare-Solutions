import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createReorderRule, deleteReorderRule, listReorderRules } from "./reorderController.ts";
import { byId, listQuery, reorderBody } from "./reorderValidation.ts";

const router = Router();
const { view, create, remove } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listReorderRules);
router.post("/", create, validate(reorderBody), createReorderRule);
router.delete("/:id", remove, validate(byId), deleteReorderRule);

export default router;
