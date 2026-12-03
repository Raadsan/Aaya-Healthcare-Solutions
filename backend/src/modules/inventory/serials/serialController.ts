import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as serials from "./serialService.ts";

export const listSerials = asyncHandler(async (req, res) => {
  const result = await serials.listSerials(req.validated.query);
  return sendSuccess(res, "Serials fetched", result.rows, 200, result.meta);
});

export const getSerial = asyncHandler(async (req, res) => {
  const row = await serials.getSerial(req.validated.params.id);
  return sendSuccess(res, "Serial fetched", row);
});

export const createSerial = asyncHandler(async (req, res) => {
  const row = await serials.createSerial(req.validated.body);
  return sendSuccess(res, "Serial created", row, 201);
});
