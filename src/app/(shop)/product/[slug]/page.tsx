import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/BuyBox";
import { Gallery } from "@/components/Gallery";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, SITE_URL } from "@/lib/constants";
import { getPublishedBySlug, getSettings, related } from "@/lib/catalog";
import { formatNaira } from "@/lib/money";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublishedBySlug((await params).slug); if (!p) return {};
  return { title: p.name, description: p.description.slice(0, 160), openGraph: { title: p.name, description: p.description.slice(0, 160), images: [p.images[0]] } };
}

export default async function ProductPage({ params }: Props) {
  const p = await getPublishedBySlug((await params).slug); if (!p) notFound();
  const [more, s] = await Promise.all([related(p), getSettings()]);
  const cat = CATEGORIES.find((c) => c.slug === p.category)?.label ?? "";
  const abs = (u: string) => (u.startsWith("http") ? u : SITE_URL + u);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.images.map(abs), offers: { "@type": "Offer", priceCurrency: "NGN", price: p.priceKobo / 100, availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${SITE_URL}/product/${p.slug}` } };
  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Link href="/shop" className="crumb">← All pieces</Link>
      <div className="pdp">
        <Gallery images={p.images} video={p.video} name={p.name} />
        <div>
          <p className="t muted" style={{ margin: "0 0 12px" }}>{cat}</p>
          <h1 className="h" style={{ margin: 0, fontSize: "clamp(34px,8vw,56px)", lineHeight: 1.02 }}>{p.name}</h1>
          <p className="price" data-testid="price">{formatNaira(p.priceKobo)}</p>
          <p className="muted" style={{ margin: "0 0 24px", lineHeight: 1.7, maxWidth: 480 }}>{p.description}</p>
          <BuyBox p={{ id: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? "/brand/logo.jpg", priceKobo: p.priceKobo, stock: p.stock, sizes: p.sizes }} whatsapp={s.whatsapp} />
          <div className="acc" style={{ marginTop: 32 }}>
            <details><summary>Delivery</summary><p className="muted">Sagamu, Ogun and Lagos orders usually arrive within 1–3 days. Other states take 3–5 days. We&apos;ll update you on WhatsApp. See <Link href="/policies" style={{ textDecoration: "underline" }}>delivery &amp; returns</Link>.</p></details>
            <details><summary>Exchanges &amp; returns</summary><p className="muted">Wrong size? Message us within 7 days and we&apos;ll arrange an exchange. Thrift items must be unworn.</p></details>
            <details><summary>Care</summary><p className="muted">Wash cold on a gentle cycle and dry in the shade. Iron satin on low.</p></details>
          </div></div></div>
      {more.length > 0 && <section style={{ paddingTop: 48 }}><h2 className="h" style={{ fontSize: 32, margin: "0 0 24px" }}>You may also love</h2><div className="grid">{more.map((m) => <ProductCard key={m.id} p={m} />)}</div></section>}
    </div>
  );
}
