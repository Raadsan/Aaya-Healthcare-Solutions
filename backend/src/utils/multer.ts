import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ApiError } from "../shared/ApiError.ts";

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed"));
      return;
    }
    cb(null, true);
  },
});

export function uploadSingle(fieldName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    uploadImage.single(fieldName)(req, res, (error) => {
      if (!error) return next();
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, "Image must be 2MB or smaller"));
      }
      return next(new ApiError(400, error.message || "Only image files are allowed"));
    });
  };
}

export function uploadProductImages(req: Request, res: Response, next: NextFunction) {
  uploadImage.fields([
    { name: "image", maxCount: 1 },
    { name: "images", maxCount: 8 },
  ])(req, res, (error) => {
    if (!error) {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      if (files?.image?.[0]) req.file = files.image[0];
      return next();
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return next(new ApiError(400, "Image must be 2MB or smaller"));
    }
    if (error instanceof multer.MulterError && error.code === "LIMIT_UNEXPECTED_FILE") {
      return next(new ApiError(400, "Too many images were uploaded"));
    }
    return next(new ApiError(400, error.message || "Only image files are allowed"));
  });
}

export function keepCurrentBodyOnImage(fieldName: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.file && !req.body[fieldName]) {
      req.body[fieldName] = "__uploaded_file__";
    }
    next();
  };
}
