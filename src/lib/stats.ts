import { eq } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { orders, products } from "./schema";

export async function dashboardStats(db: Db = getDb(), now = new Date()) {
  const all = await db.select().from(orders);
  const paid = all.filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled");
  const count = (s: string) => all.filter((o) => o.status === s && o.paymentStatus === "paid").length;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d; });
  const bars = days.map((d) => { const end = d.getTime() + 864e5; return { label: d.toLocaleDateString("en-NG", { weekday: "short" }), kobo: paid.filter((o) => o.paidAt && o.paidAt.getTime() >= d.getTime() && o.paidAt.getTime() < end).reduce((s, o) => s + o.totalKobo, 0) }; });
  const live = await db.select().from(products).where(eq(products.status, "published"));
  return {
    newOrders: count("new"), toDeliver: count("packed") + count("out"), revenueKobo: paid.reduce((s, o) => s + o.totalKobo, 0),
    last7Kobo: bars.reduce((s, b) => s + b.kobo, 0), bars, review: all.filter((o) => o.needsReview && o.status !== "cancelled").length,
    awaiting: all.filter((o) => o.paymentStatus === "pending" && o.status === "new").length,
    live: live.length, lowStock: live.filter((p) => p.stock <= 1).map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
  };
}
