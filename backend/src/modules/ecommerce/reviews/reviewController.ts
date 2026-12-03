import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as reviewService from "./reviewService.ts";

export const listReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.listReviews(req.validated.query);
  return sendSuccess(res, "Reviews fetched", result.items, 200, result.meta);
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listMine(req.customer.id);
  return sendSuccess(res, "Reviews fetched", reviews);
});

export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.customer.id, req.validated.body);
  return sendSuccess(res, "Review submitted", review, 201);
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(req.customer.id, req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Review updated", review);
});

export const deleteReview = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(req.customer.id, req.validated.params.id);
  return sendSuccess(res, "Review deleted");
});

export const approveReview = asyncHandler(async (req, res) => {
  const review = await reviewService.setApproval(req.validated.params.id, req.validated.body.isApproved);
  return sendSuccess(res, "Review approval updated", review);
});
