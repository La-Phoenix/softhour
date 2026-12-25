import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { getOrderBySeq, getOrderItems, listOrders } from "@/lib/orders";
import { nextLabel, nextStatus } from "@/lib/orderState";
import { orderNo, seqFromNo } from "@/lib/schema";
import { formatNaira } from "@/lib/money";
import { formatPhone, whatsappLink } from "@/lib/phone";
import { Timeline } from "@/components/Timeline";
import { changeOrderStatus } from "../../actions";

export const metadata: Metadata = { title: "Orders" };
const when = (d: Date) => d.toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; o?: string; msg?: string }> }) {
  const sp = await searchParams;
  const status = ORDER_STATUSES.find((s) => s === sp.status);
  const all = await listOrders();
  const shown = all.filter((o) => (status ? o.status === status : true) && (o.paymentStatus === "paid" || o.status === "cancelled" || status === undefined));
  const count = (s?: OrderStatus) => all.filter((o) => (s ? o.status === s : true) && o.paymentStatus === "paid").length;
  const open = sp.o ? await getOrderBySeq(seqFromNo(sp.o)) : null; if (sp.o && !open) notFound();
  const items = open ? await getOrderItems(open.seq) : [];
  const base = status ? `/admin/orders?status=${status}` : "/admin/orders";
  return (
    <div className="pg">
      <h1 className="h">Orders</h1>
      <div className="filters" role="navigation" aria-label="Order status">
        {[undefined, ...ORDER_STATUSES].map((s) => <Link key={s ?? "all"} href={s ? `/admin/orders?status=${s}` : "/admin/orders"} className="chipx" style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }} aria-pressed={status === s}>{s ? STATUS_LABEL[s] : "All"} · {s === undefined ? all.length : s === "cancelled" ? all.filter((o) => o.status === "cancelled").length : count(s)}</Link>)}
      </div>
      {sp.msg && <p className="flash" role="status">{sp.msg}</p>}
      <div className="list" data-testid="orders-list">
        {shown.length === 0 && <p style={{ padding: 28, textAlign: "center", color: "var(--muted)", margin: 0 }}>No orders here yet.</p>}
        {shown.map((o) => (
          <Link key={o.seq} href={`${base}${base.includes("?") ? "&" : "?"}o=${orderNo(o.seq)}`} className="lrow" data-testid="order-row">
            <div style={{ flex: "1 1 120px" }}><strong>{orderNo(o.seq)}</strong><div style={{ fontSize: 13, color: "var(--muted)" }}>{when(o.createdAt)}</div></div>
            <div style={{ flex: "2 1 160px" }}>{o.name}<div style={{ fontSize: 13, color: "var(--muted)" }}>{o.method === "pickup" ? "Pickup" : o.zoneName}</div></div>
            <strong style={{ flex: "1 1 90px" }}>{formatNaira(o.totalKobo)}</strong>
            {o.needsReview && <span className="pill s-pending">Check</span>}
            <span className={`pill s-${o.paymentStatus === "paid" ? o.status : "pending"}`}>{o.paymentStatus === "paid" ? STATUS_LABEL[o.status] : "Unpaid"}</span>
          </Link>))}
      </div>

      {open && (
        <div className="panel" role="dialog" aria-modal="true" aria-label={`Order ${orderNo(open.seq)}`}>
          <Link href={base} className="back" aria-label="Close order" />
          <aside>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div><p className="t" style={{ margin: 0, color: "var(--muted)" }}>Order</p><h2 className="h" style={{ margin: 0, fontSize: 32 }}>{orderNo(open.seq)}</h2></div>
              <Link href={base} className="abtn" aria-label="Close">×</Link></div>
            {open.paymentStatus === "paid" && open.status !== "cancelled" && <Timeline status={open.status} />}
            {open.needsReview && <p className="alert" role="alert">This was paid after the item sold out, or the amount didn&apos;t match. Please check stock and contact the customer.</p>}
            {open.paymentStatus !== "paid" && <p className="alert">Not paid yet. {open.status === "cancelled" ? "The stock hold expired." : "Items are held for 30 minutes."}</p>}
            <section className="cardx" style={{ marginBottom: 12 }}><p className="sec-h">Customer</p><strong>{open.name}</strong><div>{formatPhone(open.phone)} · {open.email}</div>
              <div style={{ color: "var(--muted)", marginTop: 6, lineHeight: 1.5 }}>{open.method === "pickup" ? "Pickup at GRA, Sagamu" : `${open.address} (${open.zoneName})`}</div>{open.note && <p style={{ margin: "8px 0 0", fontStyle: "italic" }}>“{open.note}”</p>}</section>
            <section className="cardx" style={{ marginBottom: 16 }}><p className="sec-h">Items</p>
              {items.map((i) => <div key={i.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0" }}><span>{i.qty} × {i.name} <span style={{ color: "var(--muted)" }}>({i.size})</span></span><span>{formatNaira(i.unitPriceKobo * i.qty)}</span></div>)}
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, color: "var(--muted)" }}><span>Delivery</span><span>{formatNaira(open.deliveryKobo)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, borderTop: "1px solid var(--line)", marginTop: 8, paddingTop: 10 }}><span>Total</span><span>{formatNaira(open.totalKobo)}</span></div>
              <p style={{ margin: "10px 0 0" }}><span className={`pill ${open.paymentStatus === "paid" ? "s-delivered" : "s-pending"}`}>{open.paymentStatus === "paid" ? "Paid with Paystack" : open.paymentStatus === "failed" ? "Payment failed" : "Awaiting payment"}</span></p></section>
            <div style={{ display: "grid", gap: 10 }}>
              {nextStatus(open.status) && open.paymentStatus === "paid" && <form action={changeOrderStatus.bind(null, open.seq, nextStatus(open.status)!)}><button className="abtn solid" style={{ width: "100%" }} data-testid="advance">{nextLabel(open.status)}</button></form>}
              <a className="abtn" href={whatsappLink(`Hi ${open.name.split(" ")[0]}, this is Soft Hour about your order ${orderNo(open.seq)}.`, "234" + open.phone.replace(/^234/, ""))}>Message customer on WhatsApp</a>
              {(open.status === "new" || open.status === "packed" || open.status === "out") && <form action={changeOrderStatus.bind(null, open.seq, "cancelled")}><button className="abtn danger" style={{ width: "100%" }}>Cancel order</button></form>}
            </div>
          </aside>
        </div>)}
    </div>
  );
}
