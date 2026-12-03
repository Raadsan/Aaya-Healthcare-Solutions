import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../../generated/prisma/client.ts";
import { ApiError } from "../shared/ApiError.ts";

export function notFoundMiddleware(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorMiddleware(error: any, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details ? { errors: error.details } : {}),
    });
  }

  if (error instanceof SyntaxError && (error as any).status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON body",
    });
  }

  if (error?.code === "P2039" || error?.code === "P1001" || error?.code === "P1017") {
    console.error(error);
    return res.status(503).json({
      success: false,
      message: "Database is unavailable",
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "A record with this value already exists",
      });
    }
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }
    if (error.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "Related record does not exist",
      });
    }
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
