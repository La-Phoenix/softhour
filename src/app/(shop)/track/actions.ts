"use server";
import { headers } from "next/headers";
import { findOrderForCustomer, getOrderItems } from "@/lib/orders";
import { trackSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { orderNo } from "@/lib/schema";
import type { OrderStatus } from "@/lib/constants";

export type TrackState = { error?: string; found?: { no: string; status: OrderStatus; paid: boolean; method: string; zone: string; totalKobo: number; items: { name: string; size: string; qty: number }[] } };

export async function trackOrder(_prev: TrackState, form: FormData): Promise<TrackState> {
  if (!rateLimit("track:" + clientIp(await headers()), 10, 60_000)) return { error: "Too many tries. Please wait a minute." };
  const r = trackSchema.safeParse({ no: form.get("no"), phone: form.get("phone") });
  if (!r.success) return { error: r.error.issues[0].message };
  const o = await findOrderForCustomer(r.data.no, r.data.phone);
  // Same message for "no such order" and "wrong phone" so nobody can probe for valid order numbers.
  if (!o) return { error: "We couldn't find an order with those details. Check the order number and the phone you used at checkout." };
  const items = await getOrderItems(o.seq);
  return { found: { no: orderNo(o.seq), status: o.status, paid: o.paymentStatus === "paid", method: o.method, zone: o.zoneName, totalKobo: o.totalKobo, items: items.map((i) => ({ name: i.name, size: i.size, qty: i.qty })) } };
}
