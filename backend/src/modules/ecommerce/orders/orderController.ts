import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as orderService from "./orderService.ts";

function actorFrom(req) {
  return {
    userId: req.user.id,
    role: req.user.role,
    customerId: req.customer?.id ?? null,
  };
}

export const listOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listOrders(req.validated.query, actorFrom(req));
  return sendSuccess(res, "Orders fetched", result.items, 200, result.meta);
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrder(req.validated.params.id, actorFrom(req));
  return sendSuccess(res, "Order fetched", order);
});

export const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.customer.id, req.validated.body);
  return sendSuccess(res, "Order placed", order, 201);
});

export const createStaffOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createStaffOrder(req.validated.body, actorFrom(req));
  return sendSuccess(res, "Order created", order, 201);
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(
    req.validated.params.id,
    { status: "reject" },
    actorFrom(req),
  );
  return sendSuccess(res, "Order cancelled", order);
});

export const rateOrder = asyncHandler(async (req, res) => {
  const order = await orderService.rateOrder(req.customer.id, req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Order rated", order);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.validated.params.id, req.validated.body, actorFrom(req));
  return sendSuccess(res, "Order status updated", order);
});

export const recordPayment = asyncHandler(async (req, res) => {
  const order = await orderService.recordPayment(req.validated.params.id, req.validated.body, actorFrom(req));
  return sendSuccess(res, "Payment recorded", order);
});

export const getReceipt = asyncHandler(async (req, res) => {
  const receipt = await orderService.getReceipt(req.validated.params.id, actorFrom(req));
  return sendSuccess(res, "Receipt fetched", receipt);
});

export const listDeliveryDrivers = asyncHandler(async (_req, res) => {
  const drivers = await orderService.listDeliveryDrivers();
  return sendSuccess(res, "Drivers fetched", drivers);
});
