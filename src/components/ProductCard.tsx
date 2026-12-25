import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/schema";
import { formatNaira } from "@/lib/money";

export const isBrandArt = (src: string) => src.startsWith("/brand/");
export function stockTag(p: Pick<Product, "stock">) { return p.stock <= 0 ? "Sold out" : p.stock === 1 ? "Last one" : null; }

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const tag = stockTag(p);
  return (
    <Link href={`/product/${p.slug}`} className={"card" + (p.stock <= 0 ? " soldout" : "")} data-testid="product-card">
      <div className="arch">
        <Image src={p.images[0] ?? "/brand/logo.jpg"} alt={p.name} fill priority={priority} sizes="(max-width: 760px) 46vw, 300px" className={isBrandArt(p.images[0] ?? "") ? "feather" : ""} />
        {tag && <span className="tag t">{tag}</span>}
      </div>
      <div className="row"><h3 className="h">{p.name}</h3><span style={{ fontWeight: 500 }}>{formatNaira(p.priceKobo)}</span></div>
    </Link>
  );
}
