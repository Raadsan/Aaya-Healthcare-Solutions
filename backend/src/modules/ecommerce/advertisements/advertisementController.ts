import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as advertisementService from "./advertisementService.ts";

export const listAds = asyncHandler(async (req, res) => {
  const result = await advertisementService.listAds(req.validated.query);
  return sendSuccess(res, "Advertisements fetched", result.items, 200, result.meta);
});

export const createAd = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "advertisements");
  const ad = await advertisementService.createAd(body);
  return sendSuccess(res, "Advertisement created", ad, 201);
});

export const updateAd = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "advertisements");
  const ad = await advertisementService.updateAd(req.validated.params.id, body);
  return sendSuccess(res, "Advertisement updated", ad);
});

export const deleteAd = asyncHandler(async (req, res) => {
  await advertisementService.deleteAd(req.validated.params.id);
  return sendSuccess(res, "Advertisement deleted");
});
