import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as reorder from "./reorderService.ts";

export const listReorderRules = asyncHandler(async (req, res) => {
  const result = await reorder.listReorderRules(req.validated.query);
  return sendSuccess(res, "Reorder rules fetched", result.rows, 200, result.meta);
});

export const createReorderRule = asyncHandler(async (req, res) => {
  const row = await reorder.createReorderRule(req.validated.body);
  return sendSuccess(res, "Reorder rule saved", row, 201);
});

export const deleteReorderRule = asyncHandler(async (req, res) => {
  await reorder.deleteReorderRule(req.validated.params.id);
  return sendSuccess(res, "Reorder rule deleted");
});
