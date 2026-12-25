import type { MetadataRoute } from "next";
import { listPublished } from "@/lib/catalog";
import { SITE_URL } from "@/lib/constants";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await listPublished();
  return [{ url: SITE_URL, priority: 1 }, { url: `${SITE_URL}/shop`, priority: 0.9 }, { url: `${SITE_URL}/policies` }, ...items.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, lastModified: p.createdAt }))];
}
