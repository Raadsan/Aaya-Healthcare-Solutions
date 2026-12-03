import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as counts from "./countService.ts";

export const listCounts = asyncHandler(async (req, res) => {
  const result = await counts.listCounts(req.validated.query);
  return sendSuccess(res, "Counts fetched", result.rows, 200, result.meta);
});

export const createCount = asyncHandler(async (req, res) => {
  const row = await counts.createCount(req.validated.body);
  return sendSuccess(res, "Stock count saved", row, 201);
});
