import { count } from "drizzle-orm";
import { getDb } from "../src/lib/db";
import { products, settings, zones } from "../src/lib/schema";
import { runMigrations } from "./migrate";

/** Sample data so the shop looks alive in development. Safe to re-run: it only fills empty tables. */
export async function seed() {
  await runMigrations();
  const db = getDb();
  const [{ n: nz }] = await db.select({ n: count() }).from(zones);
  if (!nz) await db.insert(zones).values([
    { id: "ogun", name: "Ogun State", feeKobo: 200000, sort: 1 },
    { id: "lagos", name: "Lagos", feeKobo: 300000, sort: 2 },
    { id: "other", name: "Other states", feeKobo: 450000, sort: 3 },
  ]);
  const [{ n: np }] = await db.select({ n: count() }).from(products);
  if (!np) await db.insert(products).values([
    { id: "p-satin-top", slug: "blush-satin-pyjama-top", name: "Blush Satin Pyjama Top", category: "tops", priceKobo: 1450000, stock: 3, sizes: ["S", "M", "L", "XL"], images: ["/brand/top.jpg"], status: "published",
      description: "Soft blush satin with black piping and a tiny heart on the pocket. Thrifted, checked and cleaned before it reaches you.", createdAt: new Date(Date.now() - 1000) },
    { id: "p-booty-shorts", slug: "booty-shorts", name: "Booty Shorts", category: "shorts", priceKobo: 750000, stock: 1, sizes: ["S", "M", "L"], images: ["/brand/shorts.jpg"], status: "published",
      description: "Stretchy black shorts with cream piping and a bow drawstring. Thrift pieces are one of a kind, so when it's gone, it's gone.", createdAt: new Date(Date.now() - 2000) },
    { id: "p-check-pants", slug: "checkered-lounge-trousers", name: "Checkered Lounge Trousers", category: "pants", priceKobo: 1200000, stock: 0, sizes: ["M", "L"], images: ["/brand/pants.jpg"], status: "published",
      description: "Relaxed black and cream gingham trousers with a drawstring waist.", createdAt: new Date(Date.now() - 3000) },
  ]);
  await db.insert(settings).values([{ key: "pickupAddress", value: "GRA, Sagamu, Ogun State" }]).onConflictDoNothing();
}
if (process.argv[1]?.endsWith("seed.ts")) seed().then(() => console.log("Seeded."));
