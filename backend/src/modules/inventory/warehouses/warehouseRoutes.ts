import { Router } from "express";
import { validate } from "../../../middleware/validateMiddleware.ts";
import { withInventoryAuth } from "../guards.ts";
import { createWarehouse, deleteWarehouse, listWarehouseProducts, listWarehouses, updateWarehouse } from "./warehouseController.ts";
import { byId, listQuery, warehouseBody, warehouseUpdate } from "./warehouseValidation.ts";

const router = Router();
const { view, create, update, remove } = withInventoryAuth(router);

router.get("/", view, validate(listQuery), listWarehouses);
router.get("/:id/products", view, validate(byId), listWarehouseProducts);
router.post("/", create, validate(warehouseBody), createWarehouse);
router.put("/:id", update, validate(warehouseUpdate), updateWarehouse);
router.delete("/:id", remove, validate(byId), deleteWarehouse);

export default router;
