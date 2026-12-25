import Link from "next/link";
import { dashboardStats } from "@/lib/stats";
import { formatNaira } from "@/lib/money";

export default async function Dashboard() {
  const s = await dashboardStats(); const max = Math.max(...s.bars.map((b) => b.kobo), 1);
  const todo = [
    s.newOrders > 0 && { href: "/admin/orders?status=new", text: `${s.newOrders} new order${s.newOrders > 1 ? "s" : ""} to pack` },
    s.review > 0 && { href: "/admin/orders", text: `${s.review} order${s.review > 1 ? "s" : ""} need${s.review > 1 ? "" : "s"} a check (paid after the item sold out)` },
    ...s.lowStock.map((p) => ({ href: `/admin/products/${p.id}`, text: p.stock === 0 ? `${p.name}: sold out` : `${p.name}: only 1 left` })),
  ].filter(Boolean) as { href: string; text: string }[];
  return (
    <div className="pg">
      <p className="t" style={{ margin: "0 0 8px", color: "var(--muted)" }}>Welcome back</p><h1 className="h">Today at Soft Hour</h1>
      <div className="stats">
        <Link href="/admin/orders?status=new" className="stat hi"><div className="t">New orders</div><div className="v" data-testid="stat-new">{s.newOrders}</div></Link>
        <Link href="/admin/orders?status=packed" className="stat"><div className="t">To deliver</div><div className="v">{s.toDeliver}</div></Link>
        <Link href="/admin/orders" className="stat"><div className="t">Sales (paid)</div><div className="v">{formatNaira(s.revenueKobo)}</div></Link>
        <Link href="/admin/products" className="stat"><div className="t">Live products</div><div className="v">{s.live}</div></Link>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        <section className="cardx" style={{ flex: "2 1 340px" }} aria-label="Sales, last 7 days">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}><h2 className="h" style={{ margin: 0, fontSize: 22 }}>Last 7 days</h2><strong>{formatNaira(s.last7Kobo)}</strong></div>
          <div className="bars">{s.bars.map((b, i) => <div key={i}><i className={i === 6 ? "today" : ""} style={{ height: `${Math.max(3, (b.kobo / max) * 100)}%` }} title={formatNaira(b.kobo)} /><span>{b.label}</span></div>)}</div>
        </section>
        <section className="cardx" style={{ flex: "1 1 280px" }}>
          <h2 className="h" style={{ margin: "0 0 10px", fontSize: 22 }}>Needs your attention</h2>
          {todo.length === 0 ? <p style={{ color: "var(--muted)" }}>All caught up ♥</p> : todo.map((t) => <Link key={t.text} href={t.href} className="lrow" style={{ padding: "14px 0", justifyContent: "space-between", flexWrap: "nowrap" }}>{t.text}<span>→</span></Link>)}
          {s.awaiting > 0 && <p style={{ color: "var(--muted)", fontSize: 13, margin: "10px 0 0" }}>{s.awaiting} checkout{s.awaiting > 1 ? "s" : ""} waiting for payment. Items are held for 30 minutes.</p>}
        </section>
      </div>
    </div>
  );
}
