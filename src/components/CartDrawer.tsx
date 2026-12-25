"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "./Providers";
import { formatNaira } from "@/lib/money";
import { Close } from "./icons";

export function CartDrawer() {
  const { items, open, setOpen, subtotal, setQty, remove, refresh, notice } = useCart(); const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (open) { refresh(); ref.current?.querySelector<HTMLElement>("button")?.focus(); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [setOpen]);
  return (
    <>
      <div className={"ovl" + (open ? " open" : "")} onClick={() => setOpen(false)} aria-hidden />
      <aside ref={ref} className={"drawer" + (open ? " open" : "")} role="dialog" aria-modal="true" aria-label="Shopping bag" aria-hidden={!open} data-testid="cart-drawer">
        <header><h2 className="h" style={{ margin: 0, fontSize: 26 }}>Your bag ({items.reduce((n, i) => n + i.qty, 0)})</h2><button className="ib" onClick={() => setOpen(false)} aria-label="Close bag"><Close /></button></header>
        <div className="body">
          {notice && <p className="alert" role="status">{notice}</p>}
          {items.length === 0 && <div style={{ textAlign: "center", padding: "48px 0" }}><span className="pk beat" style={{ fontSize: 30 }}>♥</span><p className="muted">Your bag is empty. Something soft is waiting for you.</p><Link href="/shop" className="btn" onClick={() => setOpen(false)}>Shop now</Link></div>}
          {items.map((i) => (
            <div className="sline" key={i.productId + i.size} style={{ alignItems: "flex-start", padding: "16px 0" }} data-testid="cart-line">
              <div className="thumb" style={{ width: 76, height: 92, borderRadius: "38px 38px 14px 14px" }}><Image src={i.image} alt="" fill sizes="76px" className={i.image.startsWith("/brand/") ? "feather" : ""} /></div>
              <div style={{ flex: 1 }}>
                <Link href={`/product/${i.slug}`} onClick={() => setOpen(false)} className="h" style={{ fontSize: 18 }}>{i.name}</Link>
                <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>Size {i.size} · {formatNaira(i.priceKobo)}</div>
                <div className="qty">
                  <button className="ib" aria-label={`Decrease ${i.name}`} onClick={() => setQty(i, i.qty - 1)}>−</button><span aria-live="polite" style={{ minWidth: 22, textAlign: "center" }}>{i.qty}</span>
                  <button className="ib" aria-label={`Increase ${i.name}`} disabled={i.qty >= Math.min(10, i.max)} onClick={() => setQty(i, i.qty + 1)}>+</button>
                  <button onClick={() => remove(i)} style={{ background: "none", border: 0, minHeight: 44, padding: "0 10px", textDecoration: "underline", fontSize: 13 }} className="muted">Remove</button></div>
              </div><strong style={{ fontSize: 14 }}>{formatNaira(i.priceKobo * i.qty)}</strong></div>))}
        </div>
        {items.length > 0 && <footer>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, fontSize: 18, marginBottom: 6 }}><span>Subtotal</span><span data-testid="cart-subtotal">{formatNaira(subtotal)}</span></div>
          <p className="muted" style={{ margin: "0 0 14px", fontSize: 13 }}>Delivery is calculated at checkout. No account needed.</p>
          <Link href="/checkout" className="btn full" onClick={() => setOpen(false)}>Checkout</Link></footer>}
      </aside>
    </>
  );
}
