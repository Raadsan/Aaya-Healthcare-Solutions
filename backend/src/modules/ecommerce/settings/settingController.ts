import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import { assertLogoSize } from "../../../utils/imageSize.ts";
import { getSettings, present, updateSettings } from "./settingService.ts";

export const readSettings = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  return sendSuccess(res, "Settings fetched", present(settings));
});

export const saveSettings = asyncHandler(async (req, res) => {
  const receiptUpload = String(req.originalUrl || req.path || "").includes("receipt");
  if (req.file && !receiptUpload) assertLogoSize(req.file);
  const current = await getSettings();
  const uploaded = await applyUploadedImage(req, {}, "logoUrl", "settings");
  const body = { ...req.validated.body };
  if (typeof body.phones === "string") {
    try {
      body.phones = JSON.parse(body.phones);
    } catch {
      body.phones = [];
    }
  }
  const settings = await updateSettings(current, {
    ...body,
    logoUrl: uploaded.logoUrl,
  });
  return sendSuccess(res, "Settings updated", settings);
});
