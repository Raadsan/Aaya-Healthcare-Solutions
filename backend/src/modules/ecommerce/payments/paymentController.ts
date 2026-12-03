import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as paymentService from "./paymentService.ts";

export const getProviders = asyncHandler(async (req, res) => {
  const providers = await paymentService.getSupportedProviders();
  return sendSuccess(res, "Payment providers fetched", providers);
});

export const initiatePayment = asyncHandler(async (req, res) => {
  const result = await paymentService.initiatePayment(req.validated.body, req.user);
  return sendSuccess(res, result.message, result, result.success ? 200 : 400);
});

export const listPayments = asyncHandler(async (req, res) => {
  const result = await paymentService.listPayments(req.validated.query);
  return sendSuccess(res, "Payments fetched", result.items, 200, result.meta);
});

export const getPayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.getPayment(req.validated.params.id);
  return sendSuccess(res, "Payment fetched", payment);
});
