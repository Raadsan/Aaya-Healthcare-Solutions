import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as deliveryService from "./deliveryService.ts";

function actorFrom(req) {
  return { userId: req.user.id, role: req.user.role };
}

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
