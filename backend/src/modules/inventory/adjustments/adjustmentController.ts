import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as adjustments from "./adjustmentService.ts";

export const listAdjustments = asyncHandler(async (req, res) => {
  const result = await adjustments.listAdjustments(req.validated.query);
  return sendSuccess(res, "Adjustments fetched", result.rows, 200, result.meta);
});

export const createAdjustment = asyncHandler(async (req, res) => {
  const row = await adjustments.createAdjustment(req.validated.body);
  return sendSuccess(res, "Adjustment posted", row, 201);
});
