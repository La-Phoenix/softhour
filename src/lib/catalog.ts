import { and, asc, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { getDb, type Db } from "./db";
import { products, settings, zones, type Product } from "./schema";
import { slugify } from "./validation";
import { BRAND, WHATSAPP } from "./constants";

export type Sort = "new" | "low" | "high";
/** LIKE pattern for a customer's search words; %, _ and \\ are escaped so they match literally. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;

export async function listPublished(opts: { category?: string; sort?: Sort; limit?: number; q?: string } = {}, db: Db = getDb()): Promise<Product[]> {
  const words = (opts.q ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 5); // every word must match the name, description or category
  const conds = [eq(products.status, "published"), ...(opts.category ? [eq(products.category, opts.category)] : []),
    ...words.map((w) => or(sql`${products.name} like ${likePattern(w)} escape '\\'`, sql`${products.description} like ${likePattern(w)} escape '\\'`, sql`${products.category} like ${likePattern(w)} escape '\\'`))];
  const where = and(...conds);
  const order = opts.sort === "low" ? asc(products.priceKobo) : opts.sort === "high" ? desc(products.priceKobo) : desc(products.createdAt);
  const q = db.select().from(products).where(where).orderBy(order);
  return opts.limit ? q.limit(opts.limit) : q;
}
export async function getPublishedBySlug(slug: string, db: Db = getDb()) { const [p] = await db.select().from(products).where(and(eq(products.slug, slug), eq(products.status, "published"))); return p ?? null; }
export async function getProductById(id: string, db: Db = getDb()) { const [p] = await db.select().from(products).where(eq(products.id, id)); return p ?? null; }
export async function related(p: Product, db: Db = getDb()) { return db.select().from(products).where(and(eq(products.status, "published"), ne(products.id, p.id))).orderBy(desc(products.createdAt)).limit(4); }
export const listAllProducts = (db: Db = getDb()) => db.select().from(products).orderBy(desc(products.createdAt));
export const productsByIds = (ids: string[], db: Db = getDb()) => (ids.length ? db.select().from(products).where(inArray(products.id, ids)) : Promise.resolve([] as Product[]));

export async function uniqueSlug(name: string, db: Db = getDb(), exceptId?: string) {
  const base = slugify(name); let slug = base, n = 2;
  for (;;) {
    const [hit] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug));
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${n++}`;
  }
}

export const listZones = (activeOnly = false, db: Db = getDb()) => (activeOnly ? db.select().from(zones).where(eq(zones.active, true)).orderBy(asc(zones.sort)) : db.select().from(zones).orderBy(asc(zones.sort)));

const DEFAULTS = { whatsapp: WHATSAPP, pickupAddress: BRAND.address, storeName: BRAND.name };
export async function getSettings(db: Db = getDb()) {
  const rows = await db.select().from(settings);
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as typeof DEFAULTS;
}
