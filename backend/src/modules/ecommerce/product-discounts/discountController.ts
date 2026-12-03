import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as discountService from "./discountService.ts";

export const listDiscounts = asyncHandler(async (req, res) => {
  const result = await discountService.listDiscounts(req.validated.query);
  return sendSuccess(res, "Discounts fetched", result.items, 200, result.meta);
});

export const getDiscount = asyncHandler(async (req, res) => {
  const discount = await discountService.getDiscount(req.validated.params.id);
  return sendSuccess(res, "Discount details fetched", discount);
});

export const createDiscount = asyncHandler(async (req, res) => {
  const discount = await discountService.createDiscount(req.validated.body);
  return sendSuccess(res, "Discount saved", discount, 201);
});

export const updateDiscount = asyncHandler(async (req, res) => {
  const discount = await discountService.updateDiscount(req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Discount updated", discount);
});

export const deleteDiscount = asyncHandler(async (req, res) => {
  await discountService.deleteDiscount(req.validated.params.id);
  return sendSuccess(res, "Discount deleted");
});
