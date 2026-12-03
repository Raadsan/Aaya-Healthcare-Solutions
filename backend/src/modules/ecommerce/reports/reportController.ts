import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as reportService from "./reportService.ts";

export const dashboardReport = asyncHandler(async (req, res) => {
  const report = await reportService.dashboardReport();
  return sendSuccess(res, "Dashboard fetched", report);
});

export const userReport = asyncHandler(async (req, res) => {
  const report = await reportService.userReport();
  return sendSuccess(res, "User report fetched", report);
});

export const customerReport = asyncHandler(async (req, res) => {
  const report = await reportService.customerReport(req.validated.query);
  return sendSuccess(res, "Customer report fetched", report);
});

export const productReport = asyncHandler(async (req, res) => {
  const report = await reportService.productReport(req.validated.query);
  return sendSuccess(res, "Product report fetched", report);
});

export const categoryReport = asyncHandler(async (req, res) => {
  const report = await reportService.categoryReport(req.validated.query);
  return sendSuccess(res, "Category report fetched", report);
});

export const deliveryReport = asyncHandler(async (req, res) => {
  const report = await reportService.deliveryReport(req.validated.query);
  return sendSuccess(res, "Delivery report fetched", report);
});

export const discountReport = asyncHandler(async (req, res) => {
  const report = await reportService.discountReport();
  return sendSuccess(res, "Discount report fetched", report);
});
