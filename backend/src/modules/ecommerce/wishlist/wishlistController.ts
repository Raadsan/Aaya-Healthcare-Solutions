import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as wishlistService from "./wishlistService.ts";

export const listWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.listWishlist(req.customer.id);
  return sendSuccess(res, "Wishlist fetched", items);
});

export const addWishlist = asyncHandler(async (req, res) => {
  const item = await wishlistService.addWishlist(req.customer.id, req.validated.body.productId);
  return sendSuccess(res, "Added to wishlist", item, 201);
});

export const removeWishlist = asyncHandler(async (req, res) => {
  await wishlistService.removeWishlist(req.customer.id, req.validated.params.productId);
  return sendSuccess(res, "Removed from wishlist");
});
