"use client";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./Providers";
import { formatNaira } from "@/lib/money";
import { whatsappLink } from "@/lib/phone";
import { WhatsApp } from "./icons";

type P = { id: string; slug: string; name: string; image: string; priceKobo: number; stock: number; sizes: string[] };

export function BuyBox({ p, whatsapp }: { p: P; whatsapp: string }) {
  const { add } = useCart(); const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : ""); const [err, setErr] = useState(false); const [done, setDone] = useState(false);
  const main = useRef<HTMLButtonElement>(null); const [bar, setBar] = useState(false); const sold = p.stock <= 0;
  useEffect(() => {
    const el = main.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 }); io.observe(el); return () => io.disconnect();
  }, []);
  const submit = () => {
    if (sold) return;
    if (!size) { setErr(true); document.getElementById("sizes")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    add({ productId: p.id, slug: p.slug, name: p.name, image: p.image, size, priceKobo: p.priceKobo, max: p.stock }); setDone(true); setTimeout(() => setDone(false), 1800);
  };
  const ask = whatsappLink(`Hi Soft Hour! I'm interested in the ${p.name}${size ? ` (size ${size})` : ""}. Is it available?`, whatsapp);
  return (
    <div>
      <p className="muted" style={{ margin: "0 0 22px", fontSize: 14 }} data-testid="stock-note">{sold ? "Sold out. Thrift pieces are one of a kind." : p.stock === 1 ? "Only one left" : "Thrifted · one of a kind"}</p>
      {!sold && <><p className="lab" id="sizes">Size{err && <span className="err" role="alert" style={{ display: "inline", marginLeft: 10 }}>Please choose a size</span>}</p>
        <div className={err ? "shake" : ""} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 24 }} role="group" aria-label="Size">
          {p.sizes.map((s) => <button key={s} className="size" aria-pressed={size === s} onClick={() => { setSize(s); setErr(false); }}>{s}</button>)}</div></>}
      <button ref={main} className="btn full" disabled={sold} onClick={submit} data-testid="add-to-bag">{sold ? "Sold out" : done ? "Added ✓" : "Add to bag"}</button>
      <a className="btn-o full" href={ask} style={{ marginTop: 10 }}><WhatsApp size={18} />{sold ? "Ask us to find another" : "Ask about this on WhatsApp"}</a>
      {!sold && <div className={"buybar" + (bar ? " show" : "")} aria-hidden={!bar}>
        <div style={{ lineHeight: 1.2 }}><div className="muted" style={{ fontSize: 12 }}>{size ? `Size ${size}` : "Choose a size"}</div><strong>{formatNaira(p.priceKobo)}</strong></div>
        <button className="btn" tabIndex={bar ? 0 : -1} onClick={submit}>{done ? "Added ✓" : "Add to bag"}</button></div>}
    </div>
  );
}
