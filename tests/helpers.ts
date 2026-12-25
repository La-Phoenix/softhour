import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb } from "@/lib/db";
import { products, zones } from "@/lib/schema";
import type { CheckoutInput } from "@/lib/validation";

/** A fresh, migrated database in a temp folder, with two products and three delivery zones. */
export async function freshDb() {
  process.env.DATABASE_URL = "file:" + join(mkdtempSync(join(tmpdir(), "sh-")), "test.db");
  const db = getDb();
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.insert(zones).values([
    { id: "ogun", name: "Ogun State", feeKobo: 200000, sort: 1 },
    { id: "lagos", name: "Lagos", feeKobo: 300000, sort: 2 },
    { id: "off", name: "Closed area", feeKobo: 999900, active: false, sort: 3 },
  ]);
  await db.insert(products).values([
    { id: "a", slug: "a", name: "Top", category: "tops", priceKobo: 1000000, stock: 3, sizes: ["S", "M"], images: ["/x.jpg"], status: "published" },
    { id: "b", slug: "b", name: "Shorts", category: "shorts", priceKobo: 500000, stock: 1, sizes: ["M"], images: ["/y.jpg"], status: "published" },
    { id: "d", slug: "d", name: "Draft", category: "tops", priceKobo: 100000, stock: 5, sizes: ["M"], images: [], status: "draft" },
  ]);
  return db;
}
export const checkout = (over: Partial<CheckoutInput> = {}): CheckoutInput => ({
  name: "Amaka Obi", phone: "2348031112222", email: "amaka@example.com", method: "delivery", zoneId: "ogun",
  address: "12 Station Road, Sagamu", note: "", items: [{ productId: "a", size: "M", qty: 1 }], ...over,
});
