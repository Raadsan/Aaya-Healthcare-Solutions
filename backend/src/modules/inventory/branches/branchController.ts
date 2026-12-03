import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as branches from "./branchService.ts";

export const listBranches = asyncHandler(async (_req, res) => {
  const rows = await branches.listBranches();
  return sendSuccess(res, "Branches fetched", rows);
});

export const createBranch = asyncHandler(async (req, res) => {
  const row = await branches.createBranch(req.validated.body);
  return sendSuccess(res, "Branch created", row, 201);
});
