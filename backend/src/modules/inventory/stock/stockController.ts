import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as stock from "./stockService.ts";

export const listStock = asyncHandler(async (req, res) => {
  const result = await stock.listStock(req.validated.query);
  return sendSuccess(res, "Stock fetched", result.rows, 200, result.meta);
});

export const listMovements = asyncHandler(async (req, res) => {
  const result = await stock.listMovements(req.validated.query);
  return sendSuccess(res, "Movements fetched", result.rows, 200, result.meta);
});
