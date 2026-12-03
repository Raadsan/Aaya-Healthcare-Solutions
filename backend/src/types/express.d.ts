import type { Request } from "express";

declare global {
  namespace Express {
    interface User {
      id: number;
      fullName?: string | null;
      email?: string | null;
      phone?: string | null;
      profileImage?: string | null;
      roleId?: number;
      isActive?: boolean;
      isVerified?: boolean;
      lastLoginAt?: Date | null;
      createdAt?: Date;
      updatedAt?: Date;
      role?: {
        id: number;
        name: string;
        description?: string | null;
        isSystem?: boolean;
        isActive?: boolean;
      } | null;
    }

    interface Request {
      user?: User;
      customer?: {
        id: number;
        userId?: number;
        isActive?: boolean;
        name?: string | null;
        phone?: string | null;
        email?: string | null;
      } | null;
      validated?: {
        body?: any;
        query?: any;
        params?: any;
      };
    }
  }
}

export type AuthedRequest = Request;
export {};
