import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderBySeq, getOrderItems } from "@/lib/orders";
import { confirmPayment, isMock } from "@/lib/paystack";
import { notifyPaid } from "@/lib/notify";
import { orderNo, seqFromNo } from "@/lib/schema";
import { formatNaira } from "@/lib/money";
import { getSettings } from "@/lib/catalog";
import { whatsappLink } from "@/lib/phone";
import { Timeline } from "@/components/Timeline";
import { OrderClient } from "./OrderClient";
import { Check } from "@/components/icons";
import { Receipt } from "@/components/Receipt";
import { PrintReceipt } from "@/components/PrintReceipt";
import { receiptData } from "@/lib/receipt";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ k?: string; reference?: string; trxref?: string }> }) {
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const seq = seqFromNo(no); let order = Number.isInteger(seq) && seq > 0 ? await getOrderBySeq(seq) : null;
  if (!order || !sp.k || order.accessToken !== sp.k) notFound();
  // Coming back from Paystack: ask Paystack (not the URL) whether it was paid.
  if (order.paymentStatus === "pending" && !isMock() && (sp.reference || sp.trxref)) {
    const r = await confirmPayment(order.reference);
    if (r.ok) { if (!r.already) await notifyPaid(r.order); order = (await getOrderBySeq(seq))!; }
  }
  const [items, s] = await Promise.all([getOrderItems(order.seq), getSettings()]);
  const n = orderNo(order.seq); const first = order.name.split(" ")[0];
  const help = whatsappLink(`Hi Soft Hour! I need help with order ${n}.`, s.whatsapp);
  const paid = order.paymentStatus === "paid";
  return (
    <div className="wrap center" style={{ padding: "40px var(--pad) 24px" }}>
      <OrderClient no={n} k={order.accessToken} state={paid ? "paid" : order.paymentStatus} />
      {paid ? <>
        <div className="okmark pop"><Check size={38} /></div>
        <p className="t muted" style={{ margin: "0 0 12px" }}>Order {n}</p>
        <h1 className="h" style={{ margin: 0, fontSize: "clamp(38px,9vw,66px)", lineHeight: 1 }}>Your package<br />is on its way<span className="pk">♥</span></h1>
        <p className="muted" style={{ margin: "20px auto 28px", maxWidth: 460, lineHeight: 1.7 }}>Thank you, {first}! We&apos;ll message you on WhatsApp as your order moves.{order.needsReview ? " One of your pieces needs a quick check, so we'll be in touch shortly." : ""}</p>
      </> : order.paymentStatus === "failed" ? <>
        <p className="t muted">Order {n}</p><h1 className="h" style={{ margin: "8px 0 0", fontSize: "clamp(34px,8vw,56px)", lineHeight: 1.05 }}>That payment didn&apos;t go through</h1>
        <p className="muted" style={{ margin: "16px auto 24px", maxWidth: 440, lineHeight: 1.7 }}>No money was taken. We&apos;re holding your items for a little while, so you can try again.</p>
      </> : <>
        <p className="t muted">Order {n}</p><h1 className="h" style={{ margin: "8px 0 0", fontSize: "clamp(34px,8vw,56px)", lineHeight: 1.05 }}>Confirming your payment…</h1>
        <p className="muted" style={{ margin: "16px auto 24px", maxWidth: 440, lineHeight: 1.7 }}>This usually takes a few seconds. If you&apos;ve already paid, this page will update by itself.</p>
      </>}
      {!paid && order.status !== "cancelled" && <button data-retry className="btn" style={{ marginBottom: 24 }}>Try payment again</button>}
      {order.status === "cancelled" && !paid && <p className="alert">This order expired. <Link href="/shop" style={{ textDecoration: "underline" }}>Start a new one</Link>.</p>}
      <div className="summary" style={{ textAlign: "left", marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: paid ? 22 : 8 }}>
          <div><div className="t muted">{paid ? "Paid" : "Total"}</div><div style={{ fontWeight: 600, fontSize: 20 }} data-testid="order-total">{formatNaira(order.totalKobo)}</div></div>
          <div><div className="t muted">{order.method === "pickup" ? "Pickup" : "Delivery"}</div><div style={{ fontWeight: 600, fontSize: 20 }}>{order.method === "pickup" ? "GRA, Sagamu" : order.zoneName}</div></div>
        </div>
        {paid && <Timeline status={order.status} />}
        {!paid && <div style={{ marginTop: 18 }}>{items.map((i) => <div key={i.id} className="sline"><span style={{ flex: 1 }}>{i.qty} × {i.name} <span className="muted">({i.size})</span></span><span>{formatNaira(i.unitPriceKobo * i.qty)}</span></div>)}</div>}
      </div>
      {paid && <><Receipt r={receiptData(order, items)} /><div className="ctas" style={{ justifyContent: "center", marginBottom: 14 }}><PrintReceipt /></div></>}
      <div className="ctas" style={{ justifyContent: "center" }}><Link href="/shop" className="btn">Keep shopping</Link><a className="btn-o" href={help}>Message us on WhatsApp</a></div>
    </div>
  );
}
