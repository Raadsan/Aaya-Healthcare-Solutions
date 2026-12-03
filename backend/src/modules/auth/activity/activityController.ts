import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as activityService from "./activityService.ts";

export const listActivity = asyncHandler(async (req, res) => {
  const result = await activityService.listActivity(req.validated.query);
  return sendSuccess(res, "Activity fetched", result.items, 200, result.meta);
});
