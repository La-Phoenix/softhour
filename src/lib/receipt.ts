import { formatNaira } from "./money";
import { BRAND, SITE_URL, WHATSAPP } from "./constants";
import { formatPhone } from "./phone";
import { orderNo, type Order, type OrderItem } from "./schema";

const fmtDate = new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" });
export const receiptDate = (d: Date | null | undefined) => (d ? fmtDate.format(d) : "");
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Everything a receipt shows, built once so the page, print view and email always agree. */
export function receiptData(order: Order, items: OrderItem[]) {
  return {
    no: orderNo(order.seq), date: receiptDate(order.paidAt ?? order.createdAt), first: order.name.split(" ")[0],
    name: order.name, phone: formatPhone(order.phone), email: order.email, reference: order.reference,
    method: order.method, where: order.method === "pickup" ? `Pickup · ${BRAND.address}` : `${order.zoneName}${order.address ? ` · ${order.address}` : ""}`,
    lines: items.map((i) => ({ name: i.name, size: i.size, qty: i.qty, unit: formatNaira(i.unitPriceKobo), total: formatNaira(i.unitPriceKobo * i.qty) })),
    subtotal: formatNaira(order.subtotalKobo), delivery: order.deliveryKobo ? formatNaira(order.deliveryKobo) : "Free", total: formatNaira(order.totalKobo),
  };
}

/** Branded HTML email. Table layout + inline styles so it renders in Gmail, Apple Mail and Outlook; web fonts fall back to Georgia. */
export function receiptEmailHtml(order: Order, items: OrderItem[], opts: { forOwner?: boolean } = {}) {
  const r = receiptData(order, items); const logo = `${SITE_URL}/brand/logo.jpg`;
  const serif = "'Bodoni Moda',Georgia,'Times New Roman',serif", sans = "Montserrat,'Helvetica Neue',Arial,sans-serif", script = "'Playball','Snell Roundhand','Apple Chancery',cursive";
  const cap = (t: string) => `<div style="font:600 10px ${sans};letter-spacing:.2em;text-transform:uppercase;color:#7a6a67">${t}</div>`;
  const rows = r.lines.map((l) => `<tr><td style="padding:14px 0;border-bottom:1px solid #eadfce;font:500 15px ${sans};color:#151111">${esc(l.name)}<div style="font:400 12px ${sans};color:#7a6a67;margin-top:3px">Size ${esc(l.size)} · Qty ${l.qty}</div></td><td align="right" style="padding:14px 0;border-bottom:1px solid #eadfce;font:500 15px ${sans};color:#151111;white-space:nowrap">${l.total}</td></tr>`).join("");
  const sum = (label: string, v: string, strong = false) => `<tr><td style="padding:6px 0;font:${strong ? 600 : 400} ${strong ? 17 : 14}px ${sans};color:#151111">${label}</td><td align="right" style="padding:6px 0;font:${strong ? 600 : 400} ${strong ? 20 : 14}px ${sans};color:#151111">${v}</td></tr>`;
  const owner = opts.forOwner ? `<tr><td style="padding:0 36px 20px"><div style="background:#F7C9CD;border-radius:14px;padding:14px 18px;font:500 14px ${sans};color:#151111"><b>New paid order.</b> ${esc(r.name)} · ${esc(r.phone)} · ${esc(r.email)}${order.note ? `<br>Note: ${esc(order.note)}` : ""}</div></td></tr>` : "";
  return `<!doctype html><html><body style="margin:0;background:#F7C9CD;padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#F9F0E3;border-radius:28px;overflow:hidden">
<tr><td align="center" style="padding:36px 36px 10px"><img src="${logo}" width="84" height="84" alt="Soft Hour" style="border-radius:50%;display:block"></td></tr>
<tr><td align="center" style="padding:6px 36px 0">${cap("Receipt")}<div style="font:800 34px ${serif};color:#151111;margin-top:10px">${r.no}</div><div style="font:400 13px ${sans};color:#7a6a67;margin-top:4px">${esc(r.date)}</div></td></tr>
<tr><td align="center" style="padding:22px 36px 26px"><div style="font:400 30px ${script};color:#E8798B;line-height:1.2">Thank you, ${esc(r.first)}!</div><div style="font:400 14px/1.6 ${sans};color:#4a3d3b;margin-top:6px">Your payment went through and your pieces are being packed with love.</div></td></tr>
${owner}
<tr><td style="padding:0 36px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #151111">${rows}</table></td></tr>
<tr><td style="padding:14px 36px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${sum("Subtotal", r.subtotal)}${sum(r.method === "pickup" ? "Pickup" : "Delivery", r.delivery)}<tr><td colspan="2" style="border-top:1px solid #151111;padding-top:8px"></td></tr>${sum("Total paid", r.total, true)}</table></td></tr>
<tr><td style="padding:22px 36px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="top" width="50%" style="padding-right:12px">${cap(r.method === "pickup" ? "Pickup" : "Delivering to")}<div style="font:400 14px/1.55 ${sans};color:#151111;margin-top:6px">${esc(r.where)}</div></td><td valign="top" width="50%">${cap("Payment")}<div style="font:400 14px/1.55 ${sans};color:#151111;margin-top:6px">Paid with Paystack<br><span style="color:#7a6a67;font-size:12px">Ref ${esc(r.reference)}</span></div></td></tr></table></td></tr>
<tr><td align="center" style="padding:26px 36px 8px"><a href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Soft Hour! Question about order ${r.no}.`)}" style="display:inline-block;background:#151111;color:#F9F0E3;font:600 12px ${sans};letter-spacing:.14em;text-transform:uppercase;text-decoration:none;padding:16px 28px;border-radius:999px">Message us on WhatsApp</a></td></tr>
<tr><td align="center" style="padding:22px 36px 34px;font:400 12px/1.7 ${sans};color:#7a6a67">${BRAND.tagline}<br>${BRAND.address} · Instagram @${BRAND.instagram} · TikTok @${BRAND.tiktok}</td></tr>
</table></td></tr></table></body></html>`;
}
