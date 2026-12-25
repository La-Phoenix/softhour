import { NextResponse } from "next/server";
import { productsByIds } from "@/lib/catalog";

export async function POST(req: Request) {
  const { ids } = (await req.json().catch(() => ({}))) as { ids?: unknown };
  if (!Array.isArray(ids) || ids.length > 20 || !ids.every((i) => typeof i === "string")) return NextResponse.json({ products: [] }, { status: 400 });
  const rows = await productsByIds(ids as string[]);
  return NextResponse.json({ products: rows.filter((p) => p.status === "published").map((p) => ({ id: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? "/brand/logo.jpg", priceKobo: p.priceKobo, stock: p.stock, sizes: p.sizes })) }, { headers: { "Cache-Control": "no-store" } });
}
