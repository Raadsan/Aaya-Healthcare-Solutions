import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createBranch, listBranches } from "./branchController.ts";
import { branchBody } from "./branchValidation.ts";

const router = Router();
const { view, create } = withInventoryAuth(router);

router.get("/", view, listBranches);
router.post("/", create, validate(branchBody), createBranch);

export default router;
