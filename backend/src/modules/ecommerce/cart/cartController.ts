import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as cartService from "./cartService.ts";

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.customer.id);
  return sendSuccess(res, "Cart fetched", cart);
});

export const addCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.customer.id, req.validated.body);
  return sendSuccess(res, "Added to cart", cart, 201);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.customer.id, req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Cart updated", cart);
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.customer.id, req.validated.params.id);
  return sendSuccess(res, "Removed from cart", cart);
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.customer.id);
  return sendSuccess(res, "Cart cleared", cart);
});
