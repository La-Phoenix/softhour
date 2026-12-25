import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { logout } from "../actions";
import { AdminNav } from "./AdminNav";
import { getDb } from "@/lib/db";
import { orders } from "@/lib/schema";
import { and, eq } from "drizzle-orm";
import { releaseExpired } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); await releaseExpired();
  const fresh = await getDb().select({ s: orders.seq }).from(orders).where(and(eq(orders.status, "new"), eq(orders.paymentStatus, "paid")));
  return (
    <div className="adm-shell">
      <aside className="adm-side" aria-label="Admin">
        <div className="logo"><span className="sc" style={{ fontSize: 34 }}>Soft</span> <span className="h" style={{ fontSize: 22 }}>Hour</span></div>
        <AdminNav newCount={fresh.length} variant="side" />
        <Link href="/" target="_blank" style={{ marginTop: 12, color: "#D9CBBF" }}>View shop ↗</Link>
        <form action={logout} style={{ marginTop: "auto" }}><button>Sign out</button></form>
      </aside>
      <main className="adm-main" id="main">{children}</main>
      <nav className="adm-tabs" aria-label="Admin"><AdminNav newCount={fresh.length} variant="tabs" /></nav>
    </div>
  );
}
