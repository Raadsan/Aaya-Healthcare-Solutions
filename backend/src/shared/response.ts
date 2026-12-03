import type { Response } from "express";

export function sendSuccess(res: Response, message: string, data: unknown = null, status = 200, meta?: unknown) {
  return res.status(status).json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  });
}
