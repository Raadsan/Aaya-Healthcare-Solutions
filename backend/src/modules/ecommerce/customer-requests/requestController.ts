import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage, uploadGallery } from "../../../utils/image.ts";
import * as requestService from "./requestService.ts";

function collectedFiles(req) {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files?.image) files.push(...req.files.image);
  if (req.files?.images) files.push(...req.files.images);
  return files;
}

export const listRequests = asyncHandler(async (req, res) => {
  const result = await requestService.listRequests(req.validated.query);
  return sendSuccess(res, "Requests fetched", result.items, 200, result.meta);
});

export const listMyRequests = asyncHandler(async (req, res) => {
  const requests = await requestService.listMine(req.customer.id);
  return sendSuccess(res, "Requests fetched", requests);
});

export const createRequest = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "customer-requests");
  const gallery = await uploadGallery(collectedFiles(req), "customer-requests");
  const images = [...gallery];
  if (body.imageUrl && body.imageUrl !== "__uploaded_file__" && !images.includes(body.imageUrl)) {
    images.unshift(body.imageUrl);
  }
  const request = await requestService.createRequest(req.customer.id, {
    ...body,
    imageUrl: images[0],
    images,
  });
  return sendSuccess(res, "Request submitted", request, 201);
});

export const updateRequest = asyncHandler(async (req, res) => {
  const request = await requestService.updateRequest(req.validated.params.id, req.validated.body, req.user);
  return sendSuccess(res, "Request updated", request);
});

export const deleteRequest = asyncHandler(async (req, res) => {
  await requestService.deleteRequest(req.customer.id, req.validated.params.id);
  return sendSuccess(res, "Request deleted");
});
