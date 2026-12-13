import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import { createAd, deleteAd, listAds, updateAd } from "./advertisementController.ts";
import { adIdSchema, createAdSchema, listAdsSchema, updateAdSchema } from "./advertisementValidation.ts";

const router = Router();

router.use(authenticate);
router.get("/", requireMenuPermission(MENU_KEYS.ADVERTISEMENTS, "view", { allowCustomer: true }), validate(listAdsSchema), listAds);
router.post(
  "/",
  requireMenuPermission(MENU_KEYS.ADVERTISEMENTS, "create"),
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(createAdSchema),
  createAd,
);
router.put(
  "/:id",
  requireMenuPermission(MENU_KEYS.ADVERTISEMENTS, "update"),
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateAdSchema),
  updateAd,
);
router.delete("/:id", requireMenuPermission(MENU_KEYS.ADVERTISEMENTS, "delete"), validate(adIdSchema), deleteAd);

export default router;
