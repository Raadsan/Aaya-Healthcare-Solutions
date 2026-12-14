import type { NextFunction, Request, Response } from "express";
import prisma from "../../db/prisma.ts";
import { ApiError } from "../shared/ApiError.ts";
import { CUSTOMER_ROLE, DELIVERY_ROLE } from "../shared/constants.ts";
import { publicUserSelect } from "../shared/userSelect.ts";
import { verifyAccessToken } from "../shared/token.ts";

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication required");
    }

    const payload = verifyAccessToken(header.slice(7).trim());
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new ApiError(401, "Invalid or expired token");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user || !user.isActive) {
      throw new ApiError(401, "Account is inactive or no longer exists");
    }
    if (!user.role?.isActive) {
      throw new ApiError(403, "Role is inactive");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return next();
    const payload = verifyAccessToken(header.slice(7).trim());
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) return next();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });
    if (!user || !user.isActive || !user.role?.isActive) return next();
    req.user = user;
    const customer = await prisma.customers.findUnique({ where: { userId: user.id } });
    if (customer?.isActive) req.customer = customer;
    next();
  } catch {
    next();
  }
}

export function requireStaff(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role?.name === CUSTOMER_ROLE) {
    return next(new ApiError(403, "Staff access required"));
  }
  next();
}

export function requireManager(req: Request, _res: Response, next: NextFunction) {
  const roleName = req.user?.role?.name;
  if (roleName === CUSTOMER_ROLE || roleName === DELIVERY_ROLE) {
    return next(new ApiError(403, "Manager access required"));
  }
  next();
}

export async function attachCustomer(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.user?.id) throw new ApiError(401, "Authentication required");
    const customer = await prisma.customers.findUnique({ where: { userId: req.user.id } });
    if (req.user.role?.name === CUSTOMER_ROLE && (!customer || !customer.isActive)) {
      throw new ApiError(403, "Customer profile required");
    }
    req.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireCustomer(req: Request, _res: Response, next: NextFunction) {
  try {
    if (!req.user?.id) throw new ApiError(401, "Authentication required");
    const customer = await prisma.customers.findUnique({ where: { userId: req.user.id } });
    if (!customer || !customer.isActive) {
      throw new ApiError(403, "Customer profile required");
    }
    req.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
}
