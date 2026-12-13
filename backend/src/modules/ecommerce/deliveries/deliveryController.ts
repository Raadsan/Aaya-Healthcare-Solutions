import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as deliveryService from "./deliveryService.ts";
import * as deliverySetup from "./deliverySetupService.ts";

function actorFrom(req) {
  return { userId: req.user.id, role: req.user.role };
}

export const quoteOptions = asyncHandler(async (req, res) => {
  const quote = await deliverySetup.quoteDelivery(req.validated.query);
  return sendSuccess(res, "Delivery options", quote);
});

export const getSetup = asyncHandler(async (_req, res) => {
  return sendSuccess(res, "Delivery setup", await deliverySetup.getSetup());
});

export const updateSetup = asyncHandler(async (req, res) => {
  return sendSuccess(res, "Delivery setup saved", await deliverySetup.updateSetup(req.validated.body));
});

export const createZone = asyncHandler(async (req, res) => {
  return sendSuccess(res, "Delivery place added", await deliverySetup.createZone(req.validated.body), 201);
});

export const updateZone = asyncHandler(async (req, res) => {
  return sendSuccess(res, "Delivery place updated", await deliverySetup.updateZone(req.validated.params.id, req.validated.body));
});

export const deleteZone = asyncHandler(async (req, res) => {
  await deliverySetup.deleteZone(req.validated.params.id);
  return sendSuccess(res, "Delivery place removed");
});

export const listDrivers = asyncHandler(async (req, res) => {
  const result = await deliveryService.listDrivers(req.validated.query);
  return sendSuccess(res, "Delivery drivers fetched", result.items, 200, result.meta);
});

export const createDriver = asyncHandler(async (req, res) => {
  const driver = await deliveryService.createDriver(req.validated.body);
  return sendSuccess(res, "Delivery driver created", driver, 201);
});

export const updateDriver = asyncHandler(async (req, res) => {
  const driver = await deliveryService.updateDriver(req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Delivery driver updated", driver);
});

export const deleteDriver = asyncHandler(async (req, res) => {
  await deliveryService.deleteDriver(req.validated.params.id);
  return sendSuccess(res, "Delivery driver deleted");
});

export const listAssignments = asyncHandler(async (req, res) => {
  const result = await deliveryService.listAssignments(req.validated.query, actorFrom(req));
  return sendSuccess(res, "Deliveries fetched", result.items, 200, result.meta);
});

export const assignOrder = asyncHandler(async (req, res) => {
  const assignment = await deliveryService.assignOrder(req.validated.body, actorFrom(req));
  return sendSuccess(res, "Order assigned", assignment, 201);
});

export const updateAssignmentStatus = asyncHandler(async (req, res) => {
  const assignment = await deliveryService.updateAssignmentStatus(
    req.validated.params.id,
    req.validated.body,
    actorFrom(req),
  );
  return sendSuccess(res, "Delivery status updated", assignment);
});
