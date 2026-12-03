import { Router } from "express";
import branchRoutes from "./branches/branchRoutes.ts";
import warehouseRoutes from "./warehouses/warehouseRoutes.ts";
import stockRoutes from "./stock/stockRoutes.ts";
import movementRoutes from "./stock/movementRoutes.ts";
import lotRoutes from "./lots/lotRoutes.ts";
import adjustmentRoutes from "./adjustments/adjustmentRoutes.ts";
import transferRoutes from "./transfers/transferRoutes.ts";
import countRoutes from "./counts/countRoutes.ts";
import reservationRoutes from "./reservations/reservationRoutes.ts";
import reorderRoutes from "./reorder/reorderRoutes.ts";
import serialRoutes from "./serials/serialRoutes.ts";

const router = Router();
router.use("/inventory/branches", branchRoutes);
router.use("/inventory/warehouses", warehouseRoutes);
router.use("/inventory/stock", stockRoutes);
router.use("/inventory/movements", movementRoutes);
router.use("/inventory/lots", lotRoutes);
router.use("/inventory/adjustments", adjustmentRoutes);
router.use("/inventory/transfers", transferRoutes);
router.use("/inventory/counts", countRoutes);
router.use("/inventory/reservations", reservationRoutes);
router.use("/inventory/reorder", reorderRoutes);
router.use("/inventory/serials", serialRoutes);

export default router;
