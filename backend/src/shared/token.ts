import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { ApiError } from "./ApiError.ts";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new ApiError(500, "JWT_SECRET is not configured");
  }
  return secret;
}

export function signAccessToken(payload: string | object | Buffer) {
  const options: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, getSecret(), options);
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    const payload = jwt.verify(token, getSecret());
    if (typeof payload === "string") {
      throw new ApiError(401, "Invalid or expired token");
    }
    return payload;
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }
}
