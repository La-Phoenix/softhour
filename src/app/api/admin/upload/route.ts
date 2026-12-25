import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/adminAuth";
import { cloudinaryConfigured } from "@/lib/storage";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/constants";

const TYPES: Record<string, { ext: string; kind: "image" | "video" }> = {
  "image/jpeg": { ext: "jpg", kind: "image" }, "image/png": { ext: "png", kind: "image" }, "image/webp": { ext: "webp", kind: "image" },
  "video/mp4": { ext: "mp4", kind: "video" }, "video/webm": { ext: "webm", kind: "video" }, "video/quicktime": { ext: "mov", kind: "video" },
};

/** Development fallback when Cloudinary isn't configured: saves to public/uploads. Not for production. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (cloudinaryConfigured()) return NextResponse.json({ error: "Uploads go straight to Cloudinary." }, { status: 400 });
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "1") return NextResponse.json({ error: "Media storage isn't set up yet." }, { status: 503 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file." }, { status: 400 });
  const t = TYPES[file.type]; if (!t) return NextResponse.json({ error: "Use a JPG, PNG or WebP photo, or an MP4 video." }, { status: 415 });
  if (file.size > (t.kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) return NextResponse.json({ error: t.kind === "image" ? "Photos must be under 8 MB." : "Videos must be under 60 MB." }, { status: 413 });
  const name = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${t.ext}`;
  await mkdir(path.join(process.cwd(), "public", "uploads"), { recursive: true });
  await writeFile(path.join(process.cwd(), "public", "uploads", name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}`, kind: t.kind });
}
