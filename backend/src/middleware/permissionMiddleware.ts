import prisma from "../../db/prisma.ts";
import { ApiError } from "../shared/ApiError.ts";
import { CUSTOMER_ROLE } from "../shared/constants.ts";
import { ACTIONS } from "../shared/permissions.ts";

function permissionField(action) {
  const field = ACTIONS[action];
  if (!field) {
    throw new ApiError(500, "Unknown permission action");
  }
  return field;
}

export function requireMenuPermission(menuKey, action, options: Record<string, any> = {}) {
  const field = permissionField(action);

  return async (req, res, next) => {
    try {
      if (options.allowCustomer && req.user?.role?.name === CUSTOMER_ROLE) {
        return next();
      }

      const access = await prisma.roleMenuAccess.findFirst({
        where: {
          roleId: req.user.roleId,
          menu: { key: menuKey, isActive: true },
        },
      });

      if (!access?.[field]) {
        throw new ApiError(403, "You do not have permission to perform this action");
      }

      req.menuAccess = access;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireSubmenuPermission(menuKey, submenuKey, action, options: Record<string, any> = {}) {
  const field = permissionField(action);

  return async (req, res, next) => {
    try {
      if (options.allowCustomer && req.user?.role?.name === CUSTOMER_ROLE) {
        return next();
      }

      const access = await prisma.roleSubMenuAccess.findFirst({
        where: {
          submenu: { key: submenuKey, isActive: true, menu: { key: menuKey, isActive: true } },
          roleMenuAccess: { roleId: req.user.roleId },
        },
      });

      if (access?.[field]) {
        req.submenuAccess = access;
        return next();
      }

      const menuAccess = await prisma.roleMenuAccess.findFirst({
        where: {
          roleId: req.user.roleId,
          menu: { key: submenuKey, isActive: true },
        },
      });

      if (!menuAccess?.[field]) {
        throw new ApiError(403, "You do not have permission to perform this action");
      }

      req.menuAccess = menuAccess;
      next();
    } catch (error) {
      next(error);
    }
  };
}
