import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as transfers from "./transferService.ts";

export const listTransfers = asyncHandler(async (req, res) => {
  const result = await transfers.listTransfers(req.validated.query);
  return sendSuccess(res, "Transfers fetched", result.rows, 200, result.meta);
});

export const createTransfer = asyncHandler(async (req, res) => {
  const row = await transfers.createTransfer(req.validated.body);
  return sendSuccess(res, "Transfer posted", row, 201);
});
