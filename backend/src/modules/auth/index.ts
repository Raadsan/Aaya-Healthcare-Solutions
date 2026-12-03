import { Router } from "express";
import authRoutes from "./auth/authRoutes.ts";
import userRoutes from "./users/userRoutes.ts";
import roleRoutes from "./roles/roleRoutes.ts";
import menuRoutes from "./menus/menuRoutes.ts";
import rolePermissionRoutes from "./role-permissions/rolePermissionRoutes.ts";
import activityRoutes from "./activity/activityRoutes.ts";

const router = Router();
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/roles", roleRoutes);
router.use("/menus", menuRoutes);
router.use("/role-permissions", rolePermissionRoutes);
router.use("/activity-logs", activityRoutes);

export default router;
