import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as lots from "./lotService.ts";

export const listLots = asyncHandler(async (req, res) => {
  const result = await lots.listLots(req.validated.query);
  return sendSuccess(res, "Lots fetched", result.rows, 200, result.meta);
});

export const createLot = asyncHandler(async (req, res) => {
  const row = await lots.createLot(req.validated.body);
  return sendSuccess(res, "Lot created", row, 201);
});
