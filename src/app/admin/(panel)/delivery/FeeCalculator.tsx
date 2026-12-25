"use client";
import { useState } from "react";
import { breakdown, PAYSTACK_FEE } from "@/lib/fees";
import { formatNaira, toKobo } from "@/lib/money";

type Z = { id: string; name: string; feeKobo: number };

/** Shows the owner what Paystack keeps for a typical order in each delivery area, so fees can be set with eyes open. */
export function FeeCalculator({ zones, defaultItemNaira }: { zones: Z[]; defaultItemNaira: number }) {
  const [v, setV] = useState(String(defaultItemNaira));
  const item = toKobo(Math.max(0, Number(v.replace(/[^0-9.]/g, "")) || 0));
  const rows = [{ id: "pickup", name: "Pickup (free)", feeKobo: 0 }, ...zones];
  return (
    <section className="cardx" aria-labelledby="fc-h" style={{ marginBottom: 28 }} data-testid="fee-calculator">
      <h2 className="h" id="fc-h" style={{ fontSize: 24, margin: "0 0 6px" }}>What Paystack keeps</h2>
      <p style={{ color: "var(--muted)", margin: "0 0 16px", fontSize: 14, lineHeight: 1.6 }}>
        Paystack charges {PAYSTACK_FEE.rate * 100}% + {formatNaira(PAYSTACK_FEE.flatKobo)} per payment (the {formatNaira(PAYSTACK_FEE.flatKobo)} is waived under {formatNaira(PAYSTACK_FEE.waiveFlatBelowKobo)}, and it never takes more than {formatNaira(PAYSTACK_FEE.capKobo)}). It is taken from the full amount the customer pays, delivery included. Try an item price to see what lands in your bank for each area.
      </p>
      <div style={{ maxWidth: 240, marginBottom: 16 }}>
        <label className="lab" htmlFor="fc-item">Item price (₦)</label>
        <input id="fc-item" className="inp" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} data-testid="fee-item" />
      </div>
      <div className="fc-wrap">
        <table className="fc" data-testid="fee-table">
          <thead><tr><th scope="col">Area</th><th scope="col">Customer pays</th><th scope="col">Paystack keeps</th><th scope="col">You receive</th><th scope="col" title="What is left of the delivery fee after Paystack's cut, if you want to keep the full item price">Left for delivery</th></tr></thead>
          <tbody>
            {rows.map((z) => { const b = breakdown(item, z.feeKobo); return (
              <tr key={z.id}><th scope="row">{z.name}</th><td data-l="Customer pays">{formatNaira(b.total)}</td><td data-l="Paystack keeps">{formatNaira(b.fee)}</td><td data-l="You receive"><strong>{formatNaira(b.net)}</strong></td><td data-l="Left for delivery" style={{ color: b.leftForDelivery < z.feeKobo * 0.5 && z.feeKobo > 0 ? "var(--err)" : undefined }}>{z.feeKobo === 0 ? "n/a" : formatNaira(b.leftForDelivery)}</td></tr>); })}
          </tbody>
        </table>
      </div>
      <p style={{ color: "var(--muted)", margin: "12px 0 0", fontSize: 12, lineHeight: 1.6 }}>
        &ldquo;Left for delivery&rdquo; is what remains of the delivery fee after Paystack&apos;s cut, if you want to keep the full item price. It goes red when Paystack takes over half the delivery fee. International cards cost more (3.9% + ₦100). These are estimates from Paystack&apos;s published rate, so check <a href="https://paystack.com/pricing" target="_blank" rel="noopener" style={{ textDecoration: "underline" }}>paystack.com/pricing</a> and your Paystack statement.
      </p>
    </section>
  );
}
