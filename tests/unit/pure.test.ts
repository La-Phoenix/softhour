import { describe, expect, it } from "vitest";
import { formatNaira, toKobo } from "@/lib/money";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { checkoutSchema, productSchema, publishableProductSchema, slugify, trackSchema } from "@/lib/validation";
import { canTransition, nextLabel, nextStatus } from "@/lib/orderState";
import { addItem, cartCount, cartSubtotal, removeItem, setQty, type CartItem } from "@/lib/cart";
import { rateLimit } from "@/lib/rateLimit";

describe("money", () => {
  it("formats kobo as naira", () => { expect(formatNaira(1450000)).toBe("₦14,500"); expect(formatNaira(150)).toBe("₦1.50"); expect(formatNaira(0)).toBe("₦0"); });
  it("converts naira to integer kobo without float drift", () => { expect(toKobo(14500)).toBe(1450000); expect(toKobo(19.99)).toBe(1999); expect(toKobo(0.1 + 0.2)).toBe(30); });
});

describe("phone", () => {
  it.each([["0803 111 2222", "2348031112222"], ["+234 803 111 2222", "2348031112222"], ["234-803-111-2222", "2348031112222"], ["(0803)1112222", "2348031112222"]])("normalises %s", (i, o) => expect(normalizePhone(i)).toBe(o));
  it.each(["", "12345", "0803111222", "08031112222333", "abcdefghijk", "+1 202 555 0143"])("rejects %s", (i) => expect(normalizePhone(i)).toBeNull());
  it("formats for display", () => expect(formatPhone("2348031112222")).toBe("08031112222"));
});

const base = { name: "Amaka Obi", phone: "0803 111 2222", email: "Amaka@Example.com", method: "delivery" as const, zoneId: "ogun", address: "12 Station Road, Sagamu", items: [{ productId: "a", size: "M", qty: 1 }] };
describe("checkout schema", () => {
  it("accepts a valid delivery order and cleans the input", () => {
    const r = checkoutSchema.parse(base);
    expect(r.phone).toBe("2348031112222"); expect(r.email).toBe("amaka@example.com");
  });
  it("needs an address and zone for delivery, not for pickup", () => {
    expect(checkoutSchema.safeParse({ ...base, address: "" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, zoneId: undefined }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, method: "pickup", address: "", zoneId: undefined }).success).toBe(true);
  });
  it.each([
    ["short name", { name: "A" }], ["bad phone", { phone: "123" }], ["bad email", { email: "nope" }], ["empty bag", { items: [] }],
    ["zero qty", { items: [{ productId: "a", size: "M", qty: 0 }] }], ["huge qty", { items: [{ productId: "a", size: "M", qty: 11 }] }], ["bot honeypot", { hp_trap: "http://spam" }],
  ])("rejects %s", (_n, patch) => expect(checkoutSchema.safeParse({ ...base, ...patch }).success).toBe(false));
});

describe("product schema (photos are required to publish, video is optional)", () => {
  const p = { name: "Satin top", description: "", price: "14500", stock: "1", category: "tops", sizes: ["M"], images: [] as string[], status: "draft" as const };
  it("lets a draft have no photos", () => expect(publishableProductSchema.safeParse(p).success).toBe(true));
  it("blocks publishing without a photo", () => {
    const r = publishableProductSchema.safeParse({ ...p, status: "published" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["images"]);
  });
  it("publishes with one photo and no video", () => expect(publishableProductSchema.safeParse({ ...p, status: "published", images: ["/a.jpg"] }).success).toBe(true));
  it("accepts a video when given", () => expect(publishableProductSchema.safeParse({ ...p, status: "published", images: ["/a.jpg"], video: "/v.mp4" }).success).toBe(true));
  it("rejects a zero price, no sizes and unknown categories", () => {
    expect(productSchema.safeParse({ ...p, price: "0" }).success).toBe(false);
    expect(productSchema.safeParse({ ...p, sizes: [] }).success).toBe(false);
    expect(productSchema.safeParse({ ...p, category: "hats" }).success).toBe(false);
  });
});

describe("track + slug", () => {
  it("normalises an order lookup", () => { const r = trackSchema.parse({ no: " sh-1042 ", phone: "0803 111 2222" }); expect(r).toEqual({ no: "SH-1042", phone: "2348031112222" }); });
  it("rejects a malformed order number", () => expect(trackSchema.safeParse({ no: "1042", phone: "08031112222" }).success).toBe(false));
  it("slugifies names", () => { expect(slugify("Blush Satin Pyjama Top!")).toBe("blush-satin-pyjama-top"); expect(slugify("  ")).toBe("item"); });
});

describe("order state machine", () => {
  it("allows the happy path in order", () => { expect(canTransition("new", "packed")).toBe(true); expect(canTransition("packed", "out")).toBe(true); expect(canTransition("out", "delivered")).toBe(true); });
  it("blocks skipping steps and going backwards", () => { expect(canTransition("new", "out")).toBe(false); expect(canTransition("new", "delivered")).toBe(false); expect(canTransition("out", "packed")).toBe(false); });
  it("locks finished orders", () => { for (const t of ["new", "packed", "out", "cancelled", "delivered"] as const) { expect(canTransition("delivered", t)).toBe(false); expect(canTransition("cancelled", t)).toBe(false); } });
  it("can cancel until delivery", () => { for (const s of ["new", "packed", "out"] as const) expect(canTransition(s, "cancelled")).toBe(true); });
  it("labels the next action", () => { expect(nextStatus("new")).toBe("packed"); expect(nextStatus("delivered")).toBeNull(); expect(nextLabel("packed")).toBe("Send out for delivery"); });
});

describe("cart", () => {
  const item = { productId: "a", slug: "a", name: "Top", image: "/x.jpg", size: "M", priceKobo: 1000000, max: 3 };
  it("adds and merges the same product and size", () => {
    let c: CartItem[] = addItem([], item); c = addItem(c, item); expect(c).toHaveLength(1); expect(c[0].qty).toBe(2);
  });
  it("keeps sizes as separate lines", () => { const c = addItem(addItem([], item), { ...item, size: "S" }); expect(c).toHaveLength(2); expect(cartCount(c)).toBe(2); });
  it("never exceeds stock", () => { let c: CartItem[] = []; for (let i = 0; i < 6; i++) c = addItem(c, item); expect(c[0].qty).toBe(3); });
  it("sets, removes and totals", () => {
    let c = addItem(addItem([], item, 2), { ...item, productId: "b", size: "L", priceKobo: 500000, max: 1 });
    expect(cartSubtotal(c)).toBe(2 * 1000000 + 500000);
    c = setQty(c, { productId: "a", size: "M" }, 99); expect(c[0].qty).toBe(3);
    c = removeItem(c, { productId: "a", size: "M" }); expect(c).toHaveLength(1);
  });
});

describe("rate limit", () => {
  it("allows up to max in a window, then blocks, then recovers", () => {
    const k = "t" + Math.random();
    expect([1, 2, 3].map((i) => rateLimit(k, 3, 1000, i))).toEqual([true, true, true]);
    expect(rateLimit(k, 3, 1000, 4)).toBe(false);
    expect(rateLimit(k, 3, 1000, 5000)).toBe(true);
  });
});

import { stockNote, stockTag } from "@/lib/stock";
describe("stock wording", () => {
  it("shows exact counts only when low and never claims 'one of a kind' for several", () => {
    expect([0, 1, 2, 5, 6, 40].map(stockTag)).toEqual(["Sold out", "Last one", "Low stock", "Low stock", null, null]);
    expect([1, 3, 5].map(stockNote)).toEqual(["Only one left", "Only 3 left", "Only 5 left"]);
    expect(stockNote(6)).toBe("In stock"); expect(stockNote(40)).not.toMatch(/\d/); expect(stockNote(3)).not.toMatch(/one of a kind/);
  });
});

import { breakdown, paystackFeeKobo } from "@/lib/fees";
describe("paystack fee estimate", () => {
  it("matches the published local rate: 1.5% + ₦100, ₦100 waived under ₦2,500, capped at ₦2,000", () => {
    expect(paystackFeeKobo(200_000)).toBe(3_000);      // ₦2,000 → ₦30
    expect(paystackFeeKobo(249_900)).toBe(3_749);      // just under the waiver line
    expect(paystackFeeKobo(250_000)).toBe(13_750);     // ₦2,500 → ₦37.50 + ₦100
    expect(paystackFeeKobo(800_000)).toBe(22_000);     // ₦8,000 → ₦220
    expect(paystackFeeKobo(1_750_000)).toBe(36_250);   // ₦17,500 → ₦362.50
    expect(paystackFeeKobo(50_000_000)).toBe(200_000); // capped
    expect(paystackFeeKobo(0)).toBe(0); expect(paystackFeeKobo(-5)).toBe(0);
  });
  it("breaks an order down", () => {
    const b = breakdown(1_450_000, 200_000); expect(b.total).toBe(1_650_000); expect(b.fee + b.net).toBe(b.total); expect(b.leftForDelivery).toBe(b.net - 1_450_000);
  });
});
