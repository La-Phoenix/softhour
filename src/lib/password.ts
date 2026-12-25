import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const a = scryptSync(password, salt, 64), b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
/** In development only, a missing ADMIN_PASSWORD_HASH falls back to a known password so the app runs out of the box. */
export function checkAdminPassword(password: string): boolean {
  // Tolerate quotes/spaces pasted around the hash (quotes are only for local .env files, not Vercel's form).
  const stored = process.env.ADMIN_PASSWORD_HASH?.trim().replace(/^(["'])(.*)\1$/, "$2").trim();
  if (stored) return verifyPassword(password, stored);
  if (process.env.NODE_ENV !== "production") return password === "softhour-dev";
  return false;
}
