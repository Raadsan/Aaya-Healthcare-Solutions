import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as warehouses from "./warehouseService.ts";

export const listWarehouses = asyncHandler(async (req, res) => {
  const result = await warehouses.listWarehouses(req.validated.query);
  return sendSuccess(res, "Warehouses fetched", result.rows, 200, result.meta);
});

export const createWarehouse = asyncHandler(async (req, res) => {
  const row = await warehouses.createWarehouse(req.validated.body);
  return sendSuccess(res, "Warehouse created", row, 201);
});

export const updateWarehouse = asyncHandler(async (req, res) => {
  const row = await warehouses.updateWarehouse(req.validated.params.id, req.validated.body);
  return sendSuccess(res, "Warehouse updated", row);
});

export const deleteWarehouse = asyncHandler(async (req, res) => {
  await warehouses.deleteWarehouse(req.validated.params.id);
  return sendSuccess(res, "Warehouse deleted");
});

export const listWarehouseProducts = asyncHandler(async (req, res) => {
  const rows = await warehouses.listWarehouseProducts(req.validated.params.id);
  return sendSuccess(res, "Warehouse products fetched", rows);
});
