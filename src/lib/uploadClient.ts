import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "./constants";

export function checkFile(file: File, kind: "image" | "video"): string | null {
  if (!file.type.startsWith(kind + "/")) return kind === "image" ? "That isn't a photo." : "That isn't a video.";
  if (file.size > (kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) return kind === "image" ? "Photos must be under 8 MB." : "Videos must be under 60 MB.";
  return null;
}

function xhr(url: string, body: FormData, onProgress: (p: number) => void): Promise<{ status: number; json: Record<string, string> }> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); x.open("POST", url);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { let json = {}; try { json = JSON.parse(x.responseText); } catch {} resolve({ status: x.status, json }); };
    x.onerror = () => reject(new Error("Network error")); x.send(body);
  });
}

/** Uploads straight to Cloudinary when configured (so big videos never pass through our server), otherwise to the local dev route. */
export async function uploadFile(file: File, kind: "image" | "video", onProgress: (p: number) => void): Promise<string> {
  const bad = checkFile(file, kind); if (bad) throw new Error(bad);
  const sign = await fetch(`/api/admin/sign?kind=${kind}`).then((r) => r.json());
  const fd = new FormData(); fd.append("file", file);
  if (sign.mode === "cloudinary") {
    for (const [k, v] of Object.entries(sign.params)) fd.append(k, String(v));
    fd.append("api_key", sign.apiKey); fd.append("signature", sign.signature);
    const r = await xhr(`https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`, fd, onProgress);
    if (r.status !== 200 || !r.json.secure_url) throw new Error("Upload failed. Please try again.");
    return r.json.secure_url;
  }
  const r = await xhr("/api/admin/upload", fd, onProgress);
  if (r.status !== 200 || !r.json.url) throw new Error(r.json.error || "Upload failed. Please try again.");
  return r.json.url;
}
