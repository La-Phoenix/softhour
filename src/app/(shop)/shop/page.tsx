import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/constants";
import { listPublished, type Sort } from "@/lib/catalog";

export const metadata: Metadata = { title: "Shop", description: "Thrift pyjamas, booty shorts, checkered lounge pants, singlets and pyjama sets." };
const SORTS: { k: Sort; label: string }[] = [{ k: "new", label: "Newest" }, { k: "low", label: "Price: low to high" }, { k: "high", label: "Price: high to low" }];

export default async function Shop({ searchParams }: { searchParams: Promise<{ cat?: string; sort?: string; q?: string }> }) {
  const sp = await searchParams;
  const cat = CATEGORIES.find((c) => c.slug === sp.cat)?.slug; const sort = (SORTS.find((s) => s.k === sp.sort)?.k ?? "new") as Sort;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const items = await listPublished({ category: cat, sort, q });
  const href = (c?: string, s?: string) => { const u = new URLSearchParams(); if (c) u.set("cat", c); if (s && s !== "new") u.set("sort", s); if (q) u.set("q", q); const str = u.toString(); return "/shop" + (str ? "?" + str : ""); };
  return (
    <div className="wrap" style={{ paddingTop: 28 }}>
      <div className="sechead"><div><p className="t muted" style={{ margin: "0 0 14px" }}>All pieces</p><h1 className="h">Shop<span className="pk">.</span></h1></div></div>
      <form action="/shop" role="search" className="searchbar" style={{ marginBottom: 18 }}>
        {cat && <input type="hidden" name="cat" value={cat} />}{sort !== "new" && <input type="hidden" name="sort" value={sort} />}
        <label htmlFor="shop-q" className="sr-only">Search the shop</label>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg>
        <input id="shop-q" className="inp" type="search" name="q" defaultValue={q} placeholder="Search pyjamas, shorts, trousers…" enterKeyHint="search" autoComplete="off" maxLength={60} data-testid="shop-search" />
        <button className="btn" type="submit">Search</button>
        {q && <Link href={href(cat, sort).replace(/([?&])q=[^&]*&?/, "$1").replace(/[?&]$/, "")} className="btn-o" data-testid="search-clear">Clear</Link>}
      </form>
      {q && <p className="muted" style={{ margin: "0 0 18px" }} role="status" data-testid="search-count">{items.length} {items.length === 1 ? "piece" : "pieces"} for “{q}”</p>}
      <div className="scrollx" role="navigation" aria-label="Filter by category" style={{ marginBottom: 10 }}>
        <Link className={"chip" + (!cat ? " on" : "")} href={href(undefined, sort)} aria-current={!cat ? "true" : undefined}>All</Link>
        {CATEGORIES.map((c) => <Link key={c.slug} className={"chip" + (cat === c.slug ? " on" : "")} href={href(c.slug, sort)} aria-current={cat === c.slug ? "true" : undefined}>{c.label}</Link>)}
      </div>
      <div className="scrollx" role="navigation" aria-label="Sort" style={{ marginBottom: 28 }}>
        {SORTS.map((s) => <Link key={s.k} className="chip" style={{ borderStyle: "dashed", ...(sort === s.k ? { borderStyle: "solid", borderColor: "var(--ink)" } : {}) }} href={href(cat, s.k)} aria-current={sort === s.k ? "true" : undefined}>{s.label}</Link>)}
      </div>
      {items.length === 0 ? <div className="center" style={{ padding: "64px 0" }}><span className="pk beat" style={{ fontSize: 30 }}>♥</span><p className="muted">{q ? `We couldn’t find anything for “${q}”. Try another word, or ask us on WhatsApp, we may have it.` : "Nothing here yet. New pieces land often, check back soon or ask us on WhatsApp."}</p><Link href={q ? href(cat, sort).replace(/([?&])q=[^&]*&?/, "$1").replace(/[?&]$/, "") : "/shop"} className="btn-o">See everything</Link></div>
        : <div className="grid" data-testid="product-grid">{items.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 2} />)}</div>}
    </div>
  );
}
