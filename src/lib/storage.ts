import { createHash } from "node:crypto";

export const cloudinaryConfigured = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** Cloudinary signed-upload signature: sha1 of the sorted "k=v" params joined by "&", plus the API secret. */
export function cloudinarySignature(params: Record<string, string | number>, secret: string): string {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

export function signUpload(kind: "image" | "video", now = Math.floor(Date.now() / 1000)) {
  const params: Record<string, string | number> = {
    folder: "soft-hour/products", timestamp: now,
    allowed_formats: kind === "image" ? "jpg,jpeg,png,webp,heic" : "mp4,mov,webm",
  };
  return {
    mode: "cloudinary" as const, cloudName: process.env.CLOUDINARY_CLOUD_NAME!, apiKey: process.env.CLOUDINARY_API_KEY!,
    resourceType: kind, params, signature: cloudinarySignature(params, process.env.CLOUDINARY_API_SECRET!),
  };
}
