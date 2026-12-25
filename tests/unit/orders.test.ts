import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { checkout, freshDb } from "../helpers";
import { createOrder, findOrderForCustomer, getOrderItems, markFailed, markPaid, OrderError, releaseExpired, setOrderStatus } from "@/lib/orders";
import { confirmPayment } from "@/lib/paystack";
import { orders, products } from "@/lib/schema";
import type { Db } from "@/lib/db";

let db: Db;
beforeEach(async () => { db = await freshDb(); });
const stock = async (id: string) => (await db.select().from(products).where(eq(products.id, id)))[0].stock;

describe("createOrder", () => {
  it("prices everything from the database, never from the browser", async () => {
    const { order, items } = await createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 2 }, { productId: "b", size: "M", qty: 1 }] }), db);
    expect(order.subtotalKobo).toBe(2 * 1000000 + 500000);
    expect(order.deliveryKobo).toBe(200000);
    expect(order.totalKobo).toBe(2700000);
    expect(items.map((i) => i.unitPriceKobo).sort((a, b) => a - b)).toEqual([500000, 1000000]);
    expect(order.paymentStatus).toBe("pending");
  });
  it("holds stock while the customer pays", async () => {
    await createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 2 }] }), db);
    expect(await stock("a")).toBe(1);
  });
  it("merges duplicate lines", async () => {
    const { items } = await createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 1 }, { productId: "a", size: "M", qty: 1 }] }), db);
    expect(items).toHaveLength(1); expect(items[0].qty).toBe(2);
  });
  it("pickup is free and needs no zone", async () => {
    const { order } = await createOrder(checkout({ method: "pickup", zoneId: undefined, address: "" }), db);
    expect(order.deliveryKobo).toBe(0); expect(order.zoneName).toBe("Pickup"); expect(order.address).toBe("");
  });
  it("refuses to oversell, and rolls everything back", async () => {
    await expect(createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 1 }, { productId: "b", size: "M", qty: 2 }] }), db)).rejects.toThrow(/Only 1 of Shorts/);
    expect(await stock("a")).toBe(3); expect(await stock("b")).toBe(1);
    expect(await db.select().from(orders)).toHaveLength(0);
  });
  it("only one buyer wins the last item", async () => {
    const results = await Promise.allSettled([createOrder(checkout({ items: [{ productId: "b", size: "M", qty: 1 }] }), db), createOrder(checkout({ items: [{ productId: "b", size: "M", qty: 1 }] }), db)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stock("b")).toBe(0);
  });
  it.each([
    ["a draft product", { items: [{ productId: "d", size: "M", qty: 1 }] }],
    ["an unknown product", { items: [{ productId: "zzz", size: "M", qty: 1 }] }],
    ["a size that isn't offered", { items: [{ productId: "a", size: "XL", qty: 1 }] }],
    ["an inactive delivery zone", { zoneId: "off" }],
    ["an unknown delivery zone", { zoneId: "nowhere" }],
  ])("rejects %s", async (_n, patch) => { await expect(createOrder(checkout(patch), db)).rejects.toBeInstanceOf(OrderError); });
});

describe("payment confirmation", () => {
  it("marks an order paid when the amount matches", async () => {
    const { order } = await createOrder(checkout(), db);
    const r = await markPaid(order.reference, order.totalKobo, db);
    expect(r.ok && !r.already).toBe(true);
    expect((await db.select().from(orders))[0].paymentStatus).toBe("paid");
  });
  it("is idempotent: a repeated webhook changes nothing", async () => {
    const { order } = await createOrder(checkout(), db);
    await markPaid(order.reference, order.totalKobo, db);
    const again = await markPaid(order.reference, order.totalKobo, db);
    expect(again.ok && again.already).toBe(true); expect(await stock("a")).toBe(2);
  });
  it("two simultaneous confirmations still pay once", async () => {
    const { order } = await createOrder(checkout(), db);
    const rs = await Promise.all([markPaid(order.reference, order.totalKobo, db), markPaid(order.reference, order.totalKobo, db)]);
    expect(rs.filter((r) => r.ok && !r.already)).toHaveLength(1);
  });
  it("rejects the wrong amount and flags the order for review", async () => {
    const { order } = await createOrder(checkout(), db);
    const r = await markPaid(order.reference, order.totalKobo - 1, db);
    expect(r).toEqual({ ok: false, reason: "amount_mismatch" });
    const [o] = await db.select().from(orders); expect(o.paymentStatus).toBe("pending"); expect(o.needsReview).toBe(true);
  });
  it("ignores unknown references", async () => expect(await markPaid("nope", 1, db)).toEqual({ ok: false, reason: "not_found" }));
  it("confirmPayment trusts Paystack's verify call, not the caller", async () => {
    const { order } = await createOrder(checkout(), db);
    const no = await confirmPayment(order.reference, db, async (reference) => ({ success: false, amountKobo: order.totalKobo, reference }));
    expect(no).toEqual({ ok: false, reason: "not_successful" });
    const yes = await confirmPayment(order.reference, db, async (reference) => ({ success: true, amountKobo: order.totalKobo, reference }));
    expect(yes.ok).toBe(true);
  });
  it("a failed payment keeps the order unpaid", async () => {
    const { order } = await createOrder(checkout(), db); await markFailed(order.reference, db);
    expect((await db.select().from(orders))[0].paymentStatus).toBe("failed");
  });
});

describe("stock holds expire", () => {
  it("gives stock back from unpaid orders after 30 minutes, but never touches paid ones", async () => {
    const unpaid = await createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 2 }] }), db);
    const paid = await createOrder(checkout({ items: [{ productId: "a", size: "S", qty: 1 }] }), db);
    await markPaid(paid.order.reference, paid.order.totalKobo, db);
    expect(await stock("a")).toBe(0);
    expect(await releaseExpired(db, new Date(Date.now() + 10 * 60_000))).toBe(0);
    expect(await releaseExpired(db, new Date(Date.now() + 31 * 60_000))).toBe(1);
    expect(await stock("a")).toBe(2);
    const [o] = await db.select().from(orders).where(eq(orders.seq, unpaid.order.seq)); expect(o.status).toBe("cancelled");
    expect(await releaseExpired(db, new Date(Date.now() + 99 * 60_000))).toBe(0);
  });
  it("a late payment on an expired order revives it when stock is still free", async () => {
    const { order } = await createOrder(checkout({ items: [{ productId: "a", size: "M", qty: 1 }] }), db);
    await releaseExpired(db, new Date(Date.now() + 31 * 60_000)); expect(await stock("a")).toBe(3);
    const r = await markPaid(order.reference, order.totalKobo, db);
    expect(r.ok).toBe(true); expect(await stock("a")).toBe(2);
    const [o] = await db.select().from(orders); expect(o.status).toBe("new"); expect(o.needsReview).toBe(false);
  });
  it("a late payment when the item is gone is accepted but flagged for the owner", async () => {
    const first = await createOrder(checkout({ items: [{ productId: "b", size: "M", qty: 1 }] }), db);
    await releaseExpired(db, new Date(Date.now() + 31 * 60_000));
    await createOrder(checkout({ items: [{ productId: "b", size: "M", qty: 1 }] }), db); // someone else buys the last one
    const r = await markPaid(first.order.reference, first.order.totalKobo, db);
    expect(r.ok).toBe(true);
    const o = (await db.select().from(orders).where(eq(orders.seq, first.order.seq)))[0];
    expect(o.paymentStatus).toBe("paid"); expect(o.needsReview).toBe(true); expect(await stock("b")).toBe(0);
  });
});

describe("fulfilment", () => {
  const paidOrder = async () => { const c = await createOrder(checkout(), db); await markPaid(c.order.reference, c.order.totalKobo, db); return c.order; };
  it("walks new → packed → out → delivered", async () => {
    const o = await paidOrder();
    for (const s of ["packed", "out", "delivered"] as const) expect((await setOrderStatus(o.seq, s, db)).status).toBe(s);
  });
  it("refuses to skip a step or move a finished order", async () => {
    const o = await paidOrder();
    await expect(setOrderStatus(o.seq, "delivered", db)).rejects.toThrow();
    for (const s of ["packed", "out", "delivered"] as const) await setOrderStatus(o.seq, s, db);
    await expect(setOrderStatus(o.seq, "cancelled", db)).rejects.toThrow();
  });
  it("won't pack or ship an unpaid order", async () => {
    const c = await createOrder(checkout(), db);
    await expect(setOrderStatus(c.order.seq, "packed", db)).rejects.toThrow(/hasn't been paid/);
  });
  it("cancelling a packed order returns stock, once", async () => {
    const o = await paidOrder(); await setOrderStatus(o.seq, "packed", db);
    await setOrderStatus(o.seq, "cancelled", db); expect(await stock("a")).toBe(3);
    await expect(setOrderStatus(o.seq, "cancelled", db)).rejects.toThrow(); expect(await stock("a")).toBe(3);
  });
});

describe("customer lookup (no accounts: order number + phone)", () => {
  it("finds an order with the right phone only", async () => {
    const { order } = await createOrder(checkout(), db); const no = `SH-${1000 + order.seq}`;
    expect((await findOrderForCustomer(no, "2348031112222", db))?.seq).toBe(order.seq);
    expect(await findOrderForCustomer(no, "2348039999999", db)).toBeNull();
    expect(await findOrderForCustomer("SH-9999", "2348031112222", db)).toBeNull();
    expect((await getOrderItems(order.seq, db))).toHaveLength(1);
  });
});

describe("shop search", () => {
  it("matches names, ignores case, needs every word, and treats % and _ literally", async () => {
    const { listPublished } = await import("@/lib/catalog");
    const all = await listPublished({}, db); expect(all.length).toBeGreaterThan(1);
    const name = all[0].name; const word = name.split(" ")[0];
    const hit = await listPublished({ q: word.toUpperCase() }, db); expect(hit.some((p) => p.id === all[0].id)).toBe(true);
    expect(await listPublished({ q: `${word} zzzznotaword` }, db)).toHaveLength(0);
    expect(await listPublished({ q: "%" }, db)).toHaveLength(0);
    expect(await listPublished({ q: "_" }, db)).toHaveLength(0);
    expect(await listPublished({ q: "   " }, db)).toHaveLength(all.length);
  });
});

describe("receipt", () => {
  it("builds the data and an email that escapes customer text", async () => {
    const { receiptData, receiptEmailHtml } = await import("@/lib/receipt");
    const { order, items } = await createOrder(checkout({ name: "<b>Amaka</b> Obi", address: "1 <script>x</script> Road" }), db);
    const r = receiptData(order, items); expect(r.no).toMatch(/^SH-\d+$/); expect(r.total).toContain("₦");
    const html = receiptEmailHtml(order, items); expect(html).toContain(r.no); expect(html).not.toContain("<script>"); expect(html).not.toContain("<b>Amaka");
  });
});
