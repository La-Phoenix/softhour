import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb } from "../src/lib/db";

export async function runMigrations() {
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
}
if (process.argv[1]?.endsWith("migrate.ts")) runMigrations().then(() => console.log("Database is up to date."));
