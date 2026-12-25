"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/Providers";
import { checkoutSchema } from "@/lib/validation";
import { formatNaira } from "@/lib/money";

type Zone = { id: string; name: string; feeKobo: number };
type Errors = Partial<Record<"name" | "phone" | "email" | "address" | "zoneId" | "items", string>>;

export function CheckoutForm({ zones, pickup }: { zones: Zone[]; pickup: string }) {
  const { items, subtotal, ready, refresh, clear, notice } = useCart();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", note: "" });
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery"); const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [serverErrors, setServerErrors] = useState<Errors>({}); const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false); const [formError, setFormError] = useState(""); const sumRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (ready) refresh(); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sumRef.current && matchMedia("(min-width: 900px)").matches) sumRef.current.open = true; }, []);

  const zone = zones.find((z) => z.id === zoneId); const fee = method === "pickup" ? 0 : zone?.feeKobo ?? 0;
  const payload = () => ({ ...f, method, zoneId: method === "delivery" ? zoneId : undefined, items: items.map((i) => ({ productId: i.productId, size: i.size, qty: i.qty })) });
  const validate = () => {
    const r = checkoutSchema.safeParse(payload()); const e: Errors = {};
    if (!r.success) for (const i of r.error.issues) { const k = String(i.path[0]) as keyof Errors; e[k] ??= i.message; }
    return e;
  };
  const errors: Errors = { ...validate(), ...serverErrors }; // always derived from the current values, so messages clear the moment a field is fixed
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF((s) => ({ ...s, [k]: e.target.value })); setServerErrors({}); };
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));
  const show = (k: keyof Errors) => (touched[k] || touched.all) && errors[k];

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault(); setFormError(""); const e = validate(); setTouched({ all: true });
    const first = Object.keys(e)[0];
    if (first) {
      const el = document.getElementById("f-" + first); el?.focus(); el?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (!el) setFormError(`Almost there: ${e[first as keyof Errors]}`); // a problem with no visible field (e.g. the bag) still gets a message
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload()) });
      const data = await res.json();
      if (res.ok && data.url) { window.location.assign(data.url); return; }
      if (data.fields) setServerErrors(data.fields);
      if (data.code === "unavailable") await refresh();
      setFormError(data.error || "Something went wrong. Please try again.");
    } catch { setFormError("We couldn't reach the server. Check your connection and try again."); }
    setBusy(false);
  };

  if (ready && items.length === 0) return <div className="center" style={{ padding: "56px 0" }} data-testid="empty-checkout"><span className="pk beat" style={{ fontSize: 30 }}>♥</span><p className="muted">{notice || "Your bag is empty."}</p><Link href="/shop" className="btn">Find something soft</Link></div>;

  const err = (k: keyof Errors) => show(k) ? <p className="err" id={`e-${k}`} role="alert">{errors[k]}</p> : null;
  const inv = (k: keyof Errors) => (show(k) ? true : undefined);
  return (
    <div className="co">
      <form onSubmit={submit} noValidate aria-label="Checkout">
        {(formError || notice) && <p className="alert" role="alert" data-testid="form-error">{formError || notice}</p>}
        <p className="t muted" style={{ margin: "0 0 14px" }}>1 · Contact (no account needed)</p>
        <div className="field"><label className="lab" htmlFor="f-name">Full name</label><input id="f-name" className="inp" autoComplete="name" value={f.name} onChange={set("name")} onBlur={blur("name")} aria-invalid={inv("name")} aria-describedby="e-name" />{err("name")}</div>
        <div className="two">
          <div className="field"><label className="lab" htmlFor="f-phone">Phone (WhatsApp)</label><input id="f-phone" className="inp" type="tel" inputMode="tel" autoComplete="tel" placeholder="0801 234 5678" value={f.phone} onChange={set("phone")} onBlur={blur("phone")} aria-invalid={inv("phone")} aria-describedby="e-phone" />{err("phone")}</div>
          <div className="field"><label className="lab" htmlFor="f-email">Email (for your receipt)</label><input id="f-email" className="inp" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set("email")} onBlur={blur("email")} aria-invalid={inv("email")} aria-describedby="e-email" />{err("email")}</div>
        </div>

        <p className="t muted" style={{ margin: "28px 0 14px" }}>2 · Delivery</p>
        <div className="two" role="group" aria-label="Delivery method" style={{ marginBottom: 16 }}>
          <button type="button" className="opt" aria-pressed={method === "delivery"} onClick={() => setMethod("delivery")}><b>Home delivery</b><span>To your door</span></button>
          <button type="button" className="opt" aria-pressed={method === "pickup"} onClick={() => setMethod("pickup")}><b>Pickup</b><span>{pickup} · free</span></button>
        </div>
        {method === "delivery" ? <>
          <div className="field"><label className="lab" htmlFor="f-address">Delivery address</label><textarea id="f-address" className="inp" autoComplete="street-address" value={f.address} onChange={set("address")} onBlur={blur("address")} aria-invalid={inv("address")} aria-describedby="e-address" />{err("address")}</div>
          <p className="lab" id="zl">Where are we sending it?</p>
          <div className="scrollx" role="group" aria-labelledby="zl" style={{ marginBottom: 8, flexWrap: "wrap" }}>{zones.map((z) => <button type="button" key={z.id} className="chip" style={{ textTransform: "none", letterSpacing: 0, fontSize: 14 }} aria-pressed={zoneId === z.id} onClick={() => setZoneId(z.id)}>{z.name} · {formatNaira(z.feeKobo)}</button>)}</div>
          {zones.length === 0 && <p className="err">Delivery isn&apos;t available right now. Choose pickup or message us on WhatsApp.</p>}
        </> : <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>We&apos;ll message you on WhatsApp when your order is ready to collect.</p>}

        <p className="t muted" style={{ margin: "28px 0 14px" }}>3 · Anything we should know? (optional)</p>
        <div className="field"><label className="sr-only" htmlFor="f-note">Order note</label><textarea id="f-note" className="inp" placeholder="Gift note, preferred delivery time…" value={f.note} onChange={set("note")} maxLength={300} /></div>

        <p className="t muted" style={{ margin: "28px 0 14px" }}>4 · Payment</p>
        <div className="opt" style={{ cursor: "default", borderColor: "var(--ink)", background: "var(--panel)" }}><b>Card, bank transfer or USSD</b><span>Paid securely with Paystack. We never see your card details.</span></div>
        <button type="submit" className="btn full" disabled={busy || !items.length} style={{ marginTop: 22 }} data-testid="pay-button">{busy ? <><svg className="spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M12 3a9 9 0 1 1-9 9" /></svg>Please wait…</> : `Pay ${formatNaira(subtotal + fee)}`}</button>
      </form>

      <aside aria-label="Order summary">
        <details className="summary" ref={sumRef}>
          <summary style={{ cursor: "pointer", fontWeight: 600, display: "flex", justifyContent: "space-between", listStyle: "none" }}><span className="h" style={{ fontSize: 22 }}>Your order</span><span>{formatNaira(subtotal + fee)}</span></summary>
          <div style={{ marginTop: 12 }}>
            {items.map((i) => <div className="sline" key={i.productId + i.size}><div className="thumb"><Image src={i.image} alt="" fill sizes="56px" className={i.image.startsWith("/brand/") ? "feather" : ""} /></div><div style={{ flex: 1 }}><div style={{ fontWeight: 600 }}>{i.name}</div><div className="muted">Size {i.size} · Qty {i.qty}</div></div><span>{formatNaira(i.priceKobo * i.qty)}</span></div>)}
            <div className="sum-t"><span className="muted">Subtotal</span><span data-testid="sum-subtotal">{formatNaira(subtotal)}</span></div>
            <div className="sum-t"><span className="muted">Delivery</span><span data-testid="sum-delivery">{method === "pickup" ? "Free pickup" : formatNaira(fee)}</span></div>
            <div className="sum-t big"><span>Total</span><span data-testid="sum-total">{formatNaira(subtotal + fee)}</span></div>
          </div></details>
      </aside>
    </div>
  );
}
