/** Signed, expiring session tokens using Web Crypto, so they work in middleware (edge) and Node alike. */
const enc = new TextEncoder();
export const SESSION_COOKIE = "sh_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const key = (secret: string, usage: KeyUsage[]) => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, usage);

export function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set (32+ characters).");
    return "dev-only-insecure-secret-do-not-use-in-production!!";
  }
  return s;
}

export async function createSession(secret: string, now = Date.now(), ttl = SESSION_TTL_SECONDS): Promise<string> {
  const body = b64(enc.encode(JSON.stringify({ r: "admin", exp: Math.floor(now / 1000) + ttl })));
  const sig = await crypto.subtle.sign("HMAC", await key(secret, ["sign"]), enc.encode(body));
  return `${body}.${b64(sig)}`;
}

export async function verifySession(token: string | undefined | null, secret: string, now = Date.now()): Promise<boolean> {
  if (!token) return false;
  const [body, sig] = token.split(".");
  if (!body || !sig) return false;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret, ["verify"]), unb64(sig), enc.encode(body));
    if (!ok) return false;
    const payload = JSON.parse(new TextDecoder().decode(unb64(body)));
    return payload.r === "admin" && typeof payload.exp === "number" && payload.exp > now / 1000;
  } catch { return false; }
}
