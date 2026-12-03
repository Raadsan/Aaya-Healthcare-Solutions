import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as featureService from "./featureService.ts";

export const listFeatures = asyncHandler(async (req, res) => {
  const result = await featureService.listFeatures(req.validated.query);
  return sendSuccess(res, "Featured products fetched", result.items, 200, result.meta);
});

export const createFeature = asyncHandler(async (req, res) => {
  const feature = await featureService.createFeature(req.validated.body);
  return sendSuccess(res, "Product marked as featured", feature, 201);
});

export const updateFeature = asyncHandler(async (req, res) => {
  const feature = await featureService.updateFeature(req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Featured period updated", feature);
});

export const deleteFeature = asyncHandler(async (req, res) => {
  await featureService.deleteFeature(req.validated.params.id);
  return sendSuccess(res, "Featured period deleted");
});
