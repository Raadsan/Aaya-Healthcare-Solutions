import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireSubmenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { createFeature, deleteFeature, listFeatures, updateFeature } from "./featureController.ts";
import { createFeatureSchema, featureIdSchema, listFeaturesSchema, updateFeatureSchema } from "./featureValidation.ts";

const router = Router();

const guard = (action) => requireSubmenuPermission(MENU_KEYS.PRODUCTS, "products-features", action);

router.use(authenticate);
router.get("/", guard("view"), validate(listFeaturesSchema), listFeatures);
router.post("/", guard("create"), validate(createFeatureSchema), createFeature);
router.put("/:id", guard("update"), validate(updateFeatureSchema), updateFeature);
router.delete("/:id", guard("delete"), validate(featureIdSchema), deleteFeature);

export default router;
