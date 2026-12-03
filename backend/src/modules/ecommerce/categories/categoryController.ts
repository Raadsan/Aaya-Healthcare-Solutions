import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as categoryService from "./categoryService.ts";

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories(req.validated.query);
  return sendSuccess(res, "Categories fetched", categories);
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategory(req.validated.params.id);
  return sendSuccess(res, "Category fetched", category);
});

export const createCategory = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "categories");
  const category = await categoryService.createCategory(body);
  return sendSuccess(res, "Category created", category, 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "categories");
  const category = await categoryService.updateCategory(req.validated.params.id, body);
  return sendSuccess(res, "Category updated", category);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.validated.params.id);
  return sendSuccess(res, "Category deleted");
});

export const createSubcategory = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "subcategories");
  const subcategory = await categoryService.createSubcategory(req.validated.params.categoryId, body);
  return sendSuccess(res, "Subcategory created", subcategory, 201);
});

export const updateSubcategory = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "subcategories");
  const subcategory = await categoryService.updateSubcategory(
    req.validated.params.categoryId,
    req.validated.params.id,
    body,
  );
  return sendSuccess(res, "Subcategory updated", subcategory);
});

export const deleteSubcategory = asyncHandler(async (req, res) => {
  await categoryService.deleteSubcategory(req.validated.params.categoryId, req.validated.params.id);
  return sendSuccess(res, "Subcategory deleted");
});
