import { createHmac, timingSafeEqual } from "node:crypto";
import { markPaid, type PaymentResult } from "./orders";
import type { Db } from "./db";

/**
 * Everything Paystack-specific lives in this file. With no PAYSTACK_SECRET_KEY the app uses a built-in demo
 * payment page, which is blocked in production. Always re-check Paystack's current docs when switching keys on.
 */
const API = "https://api.paystack.co";
export const isMock = () => !process.env.PAYSTACK_SECRET_KEY;
const headers = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" });

export async function initializeTransaction(p: { email: string; amountKobo: number; reference: string; callbackUrl: string; metadata?: Record<string, unknown> }): Promise<{ url: string }> {
  if (isMock()) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_PAY !== "1") throw new Error("Payments are not configured.");
    return { url: `/pay/mock?reference=${encodeURIComponent(p.reference)}` };
  }
  const res = await fetch(`${API}/transaction/initialize`, {
    method: "POST", headers: headers(), signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ email: p.email, amount: p.amountKobo, reference: p.reference, callback_url: p.callbackUrl, currency: "NGN", metadata: p.metadata }),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; data?: { authorization_url?: string } } | null;
  if (!res.ok || !json?.status || !json.data?.authorization_url) throw new Error("Could not start the payment. Please try again.");
  return { url: json.data.authorization_url };
}

export type Verified = { success: boolean; amountKobo: number; reference: string };
export async function verifyTransaction(reference: string): Promise<Verified> {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, { headers: headers(), signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const json = (await res.json().catch(() => null)) as { status?: boolean; data?: { status?: string; amount?: number; reference?: string } } | null;
  return { success: !!json?.status && json.data?.status === "success", amountKobo: json?.data?.amount ?? 0, reference: json?.data?.reference ?? reference };
}

/** Webhook signature: hex HMAC-SHA512 of the raw request body, keyed with the secret key, sent as x-paystack-signature. */
export function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature.toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The single source of truth for "is this order paid?". We never trust the webhook body alone: we ask Paystack. */
export async function confirmPayment(reference: string, db?: Db, verify: (r: string) => Promise<Verified> = verifyTransaction): Promise<PaymentResult | { ok: false; reason: "not_successful" }> {
  const v = await verify(reference);
  if (!v.success) return { ok: false, reason: "not_successful" };
  return markPaid(reference, v.amountKobo, db);
}
