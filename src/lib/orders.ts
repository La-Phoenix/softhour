import { randomBytes } from "node:crypto";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { getDb, transact, type Db } from "./db";
import { orderItems, orders, products, zones, orderNo, type Order, type OrderItem } from "./schema";
import { canTransition } from "./orderState";
import { RESERVATION_MINUTES, type OrderStatus } from "./constants";
import type { CheckoutInput } from "./validation";

export class OrderError extends Error {
  constructor(message: string, public code: "unavailable" | "invalid" | "state" = "invalid") { super(message); }
}
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function restock(tx: Tx | Db, orderSeq: number) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderSeq, orderSeq));
  for (const it of items) await tx.update(products).set({ stock: sql`${products.stock} + ${it.qty}` }).where(eq(products.id, it.productId));
}
/** Try to take stock again for an order. Returns false if anything is no longer available. */
async function reserve(tx: Tx, orderSeq: number): Promise<boolean> {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderSeq, orderSeq));
  for (const it of items) {
    const r = await tx.update(products).set({ stock: sql`${products.stock} - ${it.qty}` }).where(and(eq(products.id, it.productId), gte(products.stock, it.qty)));
    if (r.rowsAffected === 0) return false;
  }
  return true;
}

/** Cancel unpaid orders whose stock hold has expired and give the stock back. */
export async function releaseExpired(db: Db = getDb(), now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - RESERVATION_MINUTES * 60_000);
  const stale = await db.select({ seq: orders.seq }).from(orders)
    .where(and(eq(orders.paymentStatus, "pending"), eq(orders.status, "new"), eq(orders.stockHeld, true), lt(orders.createdAt, cutoff)));
  let n = 0;
  for (const { seq } of stale) {
    await transact(db, async (tx) => {
      const r = await tx.update(orders).set({ status: "cancelled", stockHeld: false })
        .where(and(eq(orders.seq, seq), eq(orders.paymentStatus, "pending"), eq(orders.stockHeld, true)));
      if (r.rowsAffected) { await restock(tx, seq); n++; }
    });
  }
  return n;
}

export type CreatedOrder = { order: Order; items: OrderItem[] };

/** Builds an order from the cart. Prices, stock and delivery fees always come from the database, never from the browser. */
export async function createOrder(input: CheckoutInput, db: Db = getDb()): Promise<CreatedOrder> {
  await releaseExpired(db);
  const lines = new Map<string, { productId: string; size: string; qty: number }>();
  for (const l of input.items) {
    const k = `${l.productId}|${l.size}`;
    lines.set(k, { ...l, qty: (lines.get(k)?.qty ?? 0) + l.qty });
  }
  const ids = [...new Set([...lines.values()].map((l) => l.productId))];
  const found = await db.select().from(products).where(inArray(products.id, ids));
  const byId = new Map(found.map((p) => [p.id, p]));
  const perProduct = new Map<string, number>();
  for (const l of lines.values()) {
    const p = byId.get(l.productId);
    if (!p || p.status !== "published") throw new OrderError("One of the items in your bag is no longer available.", "unavailable");
    if (!p.sizes.includes(l.size)) throw new OrderError(`${p.name} isn't available in size ${l.size}.`, "unavailable");
    perProduct.set(p.id, (perProduct.get(p.id) ?? 0) + l.qty);
  }
  for (const [id, qty] of perProduct) {
    const p = byId.get(id)!;
    if (p.stock < qty) throw new OrderError(p.stock <= 0 ? `${p.name} has just sold out.` : `Only ${p.stock} of ${p.name} left.`, "unavailable");
  }
  let deliveryKobo = 0, zoneName = "";
  if (input.method === "delivery") {
    const [z] = await db.select().from(zones).where(eq(zones.id, input.zoneId ?? ""));
    if (!z || !z.active) throw new OrderError("We can't deliver to that area right now.", "invalid");
    deliveryKobo = z.feeKobo; zoneName = z.name;
  } else zoneName = "Pickup";
  const subtotalKobo = [...lines.values()].reduce((s, l) => s + byId.get(l.productId)!.priceKobo * l.qty, 0);

  return transact(db, async (tx) => {
    for (const [id, qty] of perProduct) {
      const r = await tx.update(products).set({ stock: sql`${products.stock} - ${qty}` }).where(and(eq(products.id, id), gte(products.stock, qty)));
      if (r.rowsAffected === 0) throw new OrderError(`${byId.get(id)!.name} has just sold out.`, "unavailable");
    }
    const [order] = await tx.insert(orders).values({
      reference: `sh_${Date.now().toString(36)}${randomBytes(5).toString("hex")}`,
      accessToken: randomBytes(12).toString("hex"),
      name: input.name, phone: input.phone, email: input.email, method: input.method, zoneName,
      address: input.method === "delivery" ? input.address : "", note: input.note,
      subtotalKobo, deliveryKobo, totalKobo: subtotalKobo + deliveryKobo,
    }).returning();
    const items = await tx.insert(orderItems).values([...lines.values()].map((l) => {
      const p = byId.get(l.productId)!;
      return { orderSeq: order.seq, productId: p.id, name: p.name, image: p.images[0] ?? "", size: l.size, qty: l.qty, unitPriceKobo: p.priceKobo };
    })).returning();
    return { order, items };
  });
}

export type PaymentResult = { ok: true; already: boolean; order: Order } | { ok: false; reason: "not_found" | "amount_mismatch" };

/** Idempotent. Safe to call from the webhook and from the return page at the same time. */
export async function markPaid(reference: string, paidKobo: number, db: Db = getDb()): Promise<PaymentResult> {
  const [order] = await db.select().from(orders).where(eq(orders.reference, reference));
  if (!order) return { ok: false, reason: "not_found" };
  if (order.paymentStatus === "paid") return { ok: true, already: true, order };
  if (paidKobo !== order.totalKobo) {
    await db.update(orders).set({ needsReview: true }).where(eq(orders.seq, order.seq));
    return { ok: false, reason: "amount_mismatch" };
  }
  return transact(db, async (tx) => {
    const claim = await tx.update(orders).set({ paymentStatus: "paid", paidAt: new Date() })
      .where(and(eq(orders.seq, order.seq), sql`${orders.paymentStatus} <> 'paid'`));
    if (claim.rowsAffected === 0) return { ok: true as const, already: true, order };
    let needsReview = false;
    if (!order.stockHeld) {
      // The hold expired before payment arrived. Take the stock again if we still can; otherwise flag it for the owner.
      if (await reserve(tx, order.seq)) await tx.update(orders).set({ stockHeld: true }).where(eq(orders.seq, order.seq));
      else needsReview = true;
    }
    await tx.update(orders).set({ status: order.status === "cancelled" ? "new" : order.status, needsReview: needsReview || order.needsReview }).where(eq(orders.seq, order.seq));
    const [fresh] = await tx.select().from(orders).where(eq(orders.seq, order.seq));
    return { ok: true as const, already: false, order: fresh };
  });
}

/** Give up on an unpaid order straight away (e.g. the payment provider could not be reached) and free its stock. */
export async function abandonOrder(seq: number, db: Db = getDb()) {
  await transact(db, async (tx) => {
    const r = await tx.update(orders).set({ status: "cancelled", stockHeld: false })
      .where(and(eq(orders.seq, seq), eq(orders.paymentStatus, "pending"), eq(orders.stockHeld, true)));
    if (r.rowsAffected) await restock(tx, seq);
  });
}

/** A new payment attempt needs a new Paystack reference. Only possible while the stock hold is still ours. */
export async function renewReference(seq: number, db: Db = getDb()): Promise<Order | null> {
  const reference = `sh_${Date.now().toString(36)}${randomBytes(5).toString("hex")}`;
  const r = await db.update(orders).set({ reference, paymentStatus: "pending" })
    .where(and(eq(orders.seq, seq), sql`${orders.paymentStatus} <> 'paid'`, eq(orders.stockHeld, true)));
  return r.rowsAffected ? getOrderBySeq(seq, db) : null;
}

export async function markFailed(reference: string, db: Db = getDb()) {
  await db.update(orders).set({ paymentStatus: "failed" }).where(and(eq(orders.reference, reference), eq(orders.paymentStatus, "pending")));
}

export async function setOrderStatus(seq: number, to: OrderStatus, db: Db = getDb()): Promise<Order> {
  return transact(db, async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.seq, seq));
    if (!o) throw new OrderError("Order not found.", "invalid");
    if (!canTransition(o.status, to)) throw new OrderError(`An order that is ${o.status} can't move to ${to}.`, "state");
    if (to !== "cancelled" && o.paymentStatus !== "paid") throw new OrderError("This order hasn't been paid yet.", "state");
    if (to === "cancelled" && o.stockHeld && (o.status === "new" || o.status === "packed")) { await restock(tx, seq); }
    await tx.update(orders).set({ status: to, stockHeld: to === "cancelled" ? false : o.stockHeld }).where(eq(orders.seq, seq));
    return { ...o, status: to };
  });
}

export const getOrderItems = (seq: number, db: Db = getDb()) => db.select().from(orderItems).where(eq(orderItems.orderSeq, seq));
export async function getOrderBySeq(seq: number, db: Db = getDb()) { const [o] = await db.select().from(orders).where(eq(orders.seq, seq)); return o ?? null; }
export async function getOrderByReference(ref: string, db: Db = getDb()) { const [o] = await db.select().from(orders).where(eq(orders.reference, ref)); return o ?? null; }
export async function findOrderForCustomer(no: string, phone: string, db: Db = getDb()) {
  const seq = Number(no.replace(/^SH-/i, "")) - 1000;
  if (!Number.isInteger(seq) || seq < 1) return null;
  const o = await getOrderBySeq(seq, db);
  return o && o.phone === phone ? o : null;
}
export async function listOrders(status?: OrderStatus, db: Db = getDb()) {
  const q = db.select().from(orders);
  return (status ? q.where(eq(orders.status, status)) : q).orderBy(desc(orders.seq)).limit(200);
}
export { orderNo };
