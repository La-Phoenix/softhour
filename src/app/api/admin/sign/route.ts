import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/adminAuth";
import { cloudinaryConfigured, signUpload } from "@/lib/storage";

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") === "video" ? "video" : "image";
  return NextResponse.json(cloudinaryConfigured() ? signUpload(kind) : { mode: "local" });
}
