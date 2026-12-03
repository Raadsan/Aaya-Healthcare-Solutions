import fs from "node:fs";
import path from "node:path";
import { ApiError } from "../shared/ApiError.ts";
import { deleteFromS3, uploadToS3 } from "./s3.ts";

async function saveLocalFile(file, folder) {
  const ext = path.extname(file.originalname || "").toLowerCase() || ".png";
  const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const targetDir = path.join(process.cwd(), "uploads", folder || "");
  await fs.promises.mkdir(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, fileName);
  await fs.promises.writeFile(targetPath, file.buffer);
  return folder ? `/uploads/${folder}/${fileName}` : `/uploads/${fileName}`;
}

export async function applyUploadedImage(req, body, field, folder) {
  if (!req.file) return body;

  try {
    const uploaded = await uploadToS3(req.file, folder);
    body[field] = uploaded.url;
    return body;
  } catch (error) {
    console.warn("S3 upload failed, falling back to local file storage:", error.message);
    try {
      const localUrl = await saveLocalFile(req.file, folder);
      body[field] = localUrl;
      return body;
    } catch (localError) {
      throw new ApiError(502, localError.message || "Image upload failed");
    }
  }
}

export async function uploadGallery(files, folder) {
  if (!files?.length) return [];

  try {
    const urls = [];
    for (const file of files) {
      try {
        const uploaded = await uploadToS3(file, folder);
        urls.push(uploaded.url);
      } catch (s3Error) {
        console.warn("S3 gallery upload failed, using local storage:", s3Error.message);
        const localUrl = await saveLocalFile(file, folder);
        urls.push(localUrl);
      }
    }
    return urls;
  } catch (error) {
    throw new ApiError(502, error.message || "Image upload failed");
  }
}

export async function removeStoredImage(url) {
  if (!url) return;
  try {
    await deleteFromS3(url);
  } catch (error) {
    console.error("Failed to delete S3 image:", error.message);
  }
}
