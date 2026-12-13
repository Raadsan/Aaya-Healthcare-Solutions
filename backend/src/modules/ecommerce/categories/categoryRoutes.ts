import { Router } from "express";
import { MENU_KEYS } from "../../../shared/permissions.ts";
import { authenticate } from "../../../middleware/authMiddleware.ts";
import { requireMenuPermission } from "../../../middleware/permissionMiddleware.ts";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { keepCurrentBodyOnImage, uploadSingle } from "../../../utils/multer.ts";
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  getCategory,
  listCategories,
  updateCategory,
  updateSubcategory,
} from "./categoryController.ts";
import {
  categoryIdSchema,
  createCategorySchema,
  createSubcategorySchema,
  listCategoriesSchema,
  subcategoryIdSchema,
  updateCategorySchema,
  updateSubcategorySchema,
} from "./categoryValidation.ts";

const router = Router();

router.use(authenticate);

const view = requireMenuPermission(MENU_KEYS.CATEGORIES, "view", { allowCustomer: true });
const create = requireMenuPermission(MENU_KEYS.CATEGORIES, "create");
const update = requireMenuPermission(MENU_KEYS.CATEGORIES, "update");
const remove = requireMenuPermission(MENU_KEYS.CATEGORIES, "delete");

router.get("/", view, validate(listCategoriesSchema), listCategories);
router.post(
  "/",
  create,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(createCategorySchema),
  createCategory,
);
router.post(
  "/:categoryId/subcategories",
  create,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(createSubcategorySchema),
  createSubcategory,
);
router.put(
  "/:categoryId/subcategories/:id",
  update,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateSubcategorySchema),
  updateSubcategory,
);
router.delete("/:categoryId/subcategories/:id", remove, validate(subcategoryIdSchema), deleteSubcategory);
router.get("/:id", view, validate(categoryIdSchema), getCategory);
router.put(
  "/:id",
  update,
  uploadSingle("image"),
  keepCurrentBodyOnImage("imageUrl"),
  validate(updateCategorySchema),
  updateCategory,
);
router.delete("/:id", remove, validate(categoryIdSchema), deleteCategory);

export default router;
