import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { validated } from "../../../shared/http.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage, uploadGallery } from "../../../utils/image.ts";
import * as productService from "./productService.ts";

async function withImages(req, body) {
  const next = await applyUploadedImage(req, body, "imageUrl", "products");
  const gallery = await uploadGallery(req.files?.images, "products");
  return { body: next, gallery };
}

export const listProducts = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(validated(req).query, req.customer?.id);
  return sendSuccess(res, "Products fetched", result.items, 200, result.meta);
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(validated(req).params.id, req.customer?.id);
  return sendSuccess(res, "Product fetched", product);
});

export const listProductReviews = asyncHandler(async (req, res) => {
  const result = await productService.listApprovedReviews(req.validated.params.id, req.validated.query);
  return sendSuccess(res, "Reviews fetched", result.items, 200, result.meta);
});

export const createProduct = asyncHandler(async (req, res) => {
  const { body, gallery } = await withImages(req, { ...req.validated.body });
  const product = await productService.createProduct(body, gallery);
  return sendSuccess(res, "Product created", product, 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { body, gallery } = await withImages(req, { ...req.validated.body });
  const product = await productService.updateProduct(req.validated.params.id, body, gallery);
  return sendSuccess(res, "Product updated", product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.validated.params.id);
  return sendSuccess(res, "Product deleted");
});

export const deleteProductImage = asyncHandler(async (req, res) => {
  await productService.deleteProductImage(req.validated.params.productId, req.validated.params.id);
  return sendSuccess(res, "Product image deleted");
});

export const createVariant = asyncHandler(async (req, res) => {
  const variant = await productService.createVariant(req.validated.params.productId, req.validated.body);
  return sendSuccess(res, "Variant created", variant, 201);
});

export const updateVariant = asyncHandler(async (req, res) => {
  const variant = await productService.updateVariant(
    req.validated.params.productId,
    req.validated.params.id,
    req.validated.body,
  );
  return sendSuccess(res, "Variant updated", variant);
});

export const deleteVariant = asyncHandler(async (req, res) => {
  await productService.deleteVariant(req.validated.params.productId, req.validated.params.id);
  return sendSuccess(res, "Variant deleted");
});
