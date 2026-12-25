import Image from "next/image";
import { BRAND } from "@/lib/constants";
import type { receiptData } from "@/lib/receipt";

/** The branded paper receipt shown after payment. Also what gets printed / saved as PDF. */
export function Receipt({ r }: { r: ReturnType<typeof receiptData> }) {
  return (
    <article className="rcpt" aria-label={`Receipt for order ${r.no}`} data-testid="receipt">
      <header className="rcpt-top">
        <Image src="/brand/logo.jpg" alt="Soft Hour" width={72} height={72} className="rcpt-logo" />
        <p className="t muted" style={{ margin: "14px 0 6px" }}>Receipt</p>
        <h2 className="h rcpt-no">{r.no}</h2>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>{r.date}</p>
      </header>
      <p className="rcpt-thanks">Thank you, {r.first}!</p>
      <div className="rcpt-lines">
        {r.lines.map((l, i) => (
          <div className="rcpt-line" key={i}><div><strong>{l.name}</strong><span className="muted">Size {l.size} · {l.qty} × {l.unit}</span></div><span>{l.total}</span></div>
        ))}
      </div>
      <dl className="rcpt-sum">
        <div><dt>Subtotal</dt><dd>{r.subtotal}</dd></div>
        <div><dt>{r.method === "pickup" ? "Pickup" : "Delivery"}</dt><dd>{r.delivery}</dd></div>
        <div className="tot"><dt>Total paid</dt><dd>{r.total}</dd></div>
      </dl>
      <div className="rcpt-meta">
        <div><p className="t muted">{r.method === "pickup" ? "Pickup" : "Delivering to"}</p><p>{r.where}</p></div>
        <div><p className="t muted">Billed to</p><p>{r.name}<br />{r.phone}</p></div>
        <div><p className="t muted">Payment</p><p>Paid with Paystack<br /><span className="muted" style={{ fontSize: 12, wordBreak: "break-all" }}>Ref {r.reference}</span></p></div>
      </div>
      <footer className="rcpt-foot">
        <p className="hand">with love, Soft Hour ♥</p>
        <p className="muted" style={{ margin: 0, fontSize: 12, lineHeight: 1.7 }}>{BRAND.tagline}<br />{BRAND.address} · @{BRAND.instagram}</p>
      </footer>
    </article>
  );
}
