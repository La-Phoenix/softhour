import { formatNaira } from "./money";
import type { Order, OrderItem } from "./schema";
import { orderNo } from "./schema";
import { getOrderItems } from "./orders";
import { receiptEmailHtml } from "./receipt";

/** Receipt to the customer and a heads-up to the owner. Uses Resend if configured, otherwise just logs. Never throws. */
export async function notifyPaid(order: Order) {
  try {
    const items = await getOrderItems(order.seq);
    const lines = items.map((i: OrderItem) => `${i.qty} × ${i.name} (${i.size}): ${formatNaira(i.unitPriceKobo * i.qty)}`).join("\n");
    const no = orderNo(order.seq);
    const where = order.method === "pickup" ? "Pickup at GRA, Sagamu" : `Delivery to ${order.zoneName}: ${order.address}`;
    const text = `Thank you for shopping with Soft Hour, ${order.name.split(" ")[0]}!\n\nOrder ${no}\n${lines}\nDelivery: ${formatNaira(order.deliveryKobo)}\nTotal paid: ${formatNaira(order.totalKobo)}\n\n${where}\n\nQuestions? Message us on WhatsApp.`;
    const key = process.env.RESEND_API_KEY;
    if (!key) { console.info(`[notify] receipt for ${no} (set RESEND_API_KEY to email it)`); return; }
    const from = process.env.EMAIL_FROM || "Soft Hour <onboarding@resend.dev>";
    const send = async (to: string, subject: string, body: string, html: string) => { const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject, text: body, html }), signal: AbortSignal.timeout(10_000) }); if (!r.ok) console.error("[notify] Resend said", r.status, await r.text().catch(() => "")); };
    await send(order.email, `Your Soft Hour receipt · ${no}`, text, receiptEmailHtml(order, items));
    if (process.env.OWNER_EMAIL) await send(process.env.OWNER_EMAIL, `New paid order ${no} (${formatNaira(order.totalKobo)})`, `${order.name} ${order.phone}\n\n${text}`, receiptEmailHtml(order, items, { forOwner: true }));
  } catch (e) { console.error("[notify] failed", e); }
}
