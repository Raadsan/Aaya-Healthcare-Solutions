import type { Request } from "express";
import { ApiError } from "./ApiError.ts";

export function authedUser(req: Request) {
  if (!req.user?.id) throw new ApiError(401, "Authentication required");
  return req.user;
}

export function validated(req: Request) {
  return req.validated ?? { body: {}, query: {}, params: {} };
}
