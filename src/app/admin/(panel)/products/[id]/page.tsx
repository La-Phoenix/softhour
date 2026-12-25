import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "../ProductForm";
import { getProductById } from "@/lib/catalog";
export const metadata: Metadata = { title: "Edit product" };
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const p = await getProductById((await params).id); if (!p) notFound();
  return <div className="pg"><h1 className="h">Edit product</h1><ProductForm initial={{ id: p.id, name: p.name, description: p.description, price: String(p.priceKobo / 100), stock: String(p.stock), category: p.category, sizes: p.sizes, images: p.images, video: p.video ?? "", status: p.status }} /></div>;
}
