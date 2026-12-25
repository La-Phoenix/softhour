import { rmSync } from "node:fs";

/** Fresh seeded database for end-to-end runs. Runs before the test web server starts. */
process.env.DATABASE_URL = "file:./data/e2e.db";
for (const f of ["data/e2e.db", "data/e2e.db-shm", "data/e2e.db-wal"]) rmSync(f, { force: true });
import("./seed").then(({ seed }) => seed()).then(async () => {
  const { getDb, schema } = await import("../src/lib/db");
  const { eq } = await import("drizzle-orm");
  await getDb().update(schema.products).set({ stock: 60 }).where(eq(schema.products.id, "p-satin-top")); // enough for every purchase test
}).then(() => console.log("e2e database ready"));
