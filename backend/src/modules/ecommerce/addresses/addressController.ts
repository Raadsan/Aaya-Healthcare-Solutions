import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as addressService from "./addressService.ts";

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await addressService.listAddresses(req.customer.id);
  return sendSuccess(res, "Addresses fetched", addresses);
});

export const createAddress = asyncHandler(async (req, res) => {
  const address = await addressService.createAddress(req.customer.id, req.validated.body);
  return sendSuccess(res, "Address created", address, 201);
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await addressService.updateAddress(req.customer.id, req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Address updated", address);
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await addressService.deleteAddress(req.customer.id, req.validated.params.id);
  return sendSuccess(res, "Address deleted");
});
