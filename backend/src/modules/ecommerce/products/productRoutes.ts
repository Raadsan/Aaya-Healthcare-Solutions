import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate, optionalAuthenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadProductImages } from "../../../utils/multer.ts";
import {
  createProduct,
  createVariant,
  deleteProduct,
  deleteProductImage,
  deleteVariant,
  getProduct,
  listProductReviews,
  listProducts,
  updateProduct,
  updateVariant,
} from "./productController.ts";
import {
  createProductSchema,
  createVariantSchema,
  listProductsSchema,
  productIdSchema,
  productReviewsSchema,
  updateProductSchema,
  updateVariantSchema,
  variantIdSchema,
} from "./productValidation.ts";

const router = Router();

router.get("/", optionalAuthenticate, validate(listProductsSchema), listProducts);
router.get("/:id/reviews", validate(productReviewsSchema), listProductReviews);
router.get("/:id", optionalAuthenticate, validate(productIdSchema), getProduct);

router.use(authenticate);

router.post(
  "/",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "create"),
  uploadProductImages,
  keepCurrentBodyOnImage("imageUrl"),
  validate(createProductSchema),
  createProduct,
);
router.put(
  "/:id",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "update"),
  uploadProductImages,
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateProductSchema),
  updateProduct,
);
router.delete("/:id", requireMenuPermission(MENU_KEYS.PRODUCTS, "delete"), validate(productIdSchema), deleteProduct);
router.post(
  "/:productId/variants",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "create"),
  validate(createVariantSchema),
  createVariant,
);
router.put(
  "/:productId/variants/:id",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "update"),
  validate(updateVariantSchema),
  updateVariant,
);
router.delete(
  "/:productId/variants/:id",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "delete"),
  validate(variantIdSchema),
  deleteVariant,
);
router.delete(
  "/:productId/images/:id",
  requireMenuPermission(MENU_KEYS.PRODUCTS, "delete"),
  validate(variantIdSchema),
  deleteProductImage,
);

export default router;
