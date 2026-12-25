import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSession, getSecret, verifySession } from "./session";

export async function isAdmin(): Promise<boolean> { return verifySession((await cookies()).get(SESSION_COOKIE)?.value, getSecret()); }
export async function requireAdmin() { if (!(await isAdmin())) redirect("/admin/login"); }
export async function startAdminSession() {
  (await cookies()).set(SESSION_COOKIE, await createSession(getSecret()), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_TTL_SECONDS });
}
export async function endAdminSession() { (await cookies()).delete(SESSION_COOKIE); }
