import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listAllProducts } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/constants";
import { formatNaira } from "@/lib/money";
import { deleteProduct, togglePublish } from "../../actions";

export const metadata: Metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const [{ msg }, items] = await Promise.all([searchParams, listAllProducts()]);
  return (
    <div className="pg">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 20 }}><h1 className="h" style={{ margin: 0 }}>Products</h1><Link href="/admin/products/new" className="abtn solid" data-testid="add-product">+ Add product</Link></div>
      {msg && <p className="flash" role="status">{msg}</p>}
      <div className="list" data-testid="products-list">
        {items.length === 0 && <p style={{ padding: 28, textAlign: "center", color: "var(--muted)", margin: 0 }}>No products yet. Add your first one.</p>}
        {items.map((p) => (
          <div className="lrow" key={p.id} data-testid="product-row">
            <div className="thumbx">{p.images[0] ? <Image src={p.images[0]} alt="" fill sizes="60px" className={p.images[0].startsWith("/brand/") ? "feather" : ""} /> : null}</div>
            <div style={{ flex: "2 1 160px" }}><strong>{p.name}</strong><div style={{ fontSize: 13, color: "var(--muted)" }}>{CATEGORIES.find((c) => c.slug === p.category)?.label} · {p.images.length} photo{p.images.length === 1 ? "" : "s"}{p.video ? " · video" : ""}</div></div>
            <strong style={{ flex: "1 1 80px" }}>{formatNaira(p.priceKobo)}</strong>
            <span style={{ flex: "1 1 80px", fontSize: 14 }}>{p.stock > 0 ? `${p.stock} in stock` : "Sold out"}</span>
            <form action={togglePublish.bind(null, p.id)}><button className={`pill ${p.status === "published" ? "s-delivered" : "s-pending"}`} style={{ border: 0, cursor: "pointer", minHeight: 44, padding: "0 16px" }} aria-label={`${p.name} is ${p.status}. ${p.status === "published" ? "Unpublish" : "Publish"}`}>{p.status === "published" ? "Published" : "Draft"}</button></form>
            <Link className="abtn" href={`/admin/products/${p.id}`}>Edit</Link>
            <form action={deleteProduct.bind(null, p.id)}><button className="abtn danger" aria-label={`Delete ${p.name}`}>Delete</button></form>
          </div>))}
      </div>
    </div>
  );
}
