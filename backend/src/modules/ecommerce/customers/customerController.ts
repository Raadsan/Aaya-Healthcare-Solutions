import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import { applyUploadedImage } from "../../../utils/image.ts";
import * as customerService from "./customerService.ts";

export const listCustomers = asyncHandler(async (req, res) => {
  const result = await customerService.listCustomers(req.validated.query);
  return sendSuccess(res, "Customers fetched", result.items, 200, result.meta);
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomer(req.validated.params.id);
  return sendSuccess(res, "Customer fetched", customer);
});

export const createCustomer = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "customers");
  const customer = await customerService.createCustomer(body);
  return sendSuccess(res, "Customer created", customer, 201);
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const body = await applyUploadedImage(req, { ...req.validated.body }, "imageUrl", "customers");
  const customer = await customerService.updateCustomer(req.validated.params.id, body);
  return sendSuccess(res, "Customer updated", customer);
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  await customerService.deleteCustomer(req.validated.params.id);
  return sendSuccess(res, "Customer deleted");
});
