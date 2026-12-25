import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type Db = LibSQLDatabase<typeof schema>;
const g = globalThis as unknown as { __sh?: { url: string; client: Client; db: Db } };

/** One shared connection per process. DATABASE_URL is read lazily so tests can point at a temp database. */
export function getDb(): Db {
  const url = process.env.DATABASE_URL || "file:./data/soft-hour.db";
  if (!g.__sh || g.__sh.url !== url) {
    const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
    g.__sh = { url, client, db: drizzle(client, { schema }) };
  }
  return g.__sh.db;
}
export { schema };

let chain: Promise<unknown> = Promise.resolve();
/**
 * Run a write transaction one at a time within this process. SQLite/libSQL files allow a single writer, and a
 * simultaneous webhook + return-page confirmation would otherwise fail with "database is locked".
 */
export function transact<T>(db: Db, fn: Parameters<Db["transaction"]>[0] extends (tx: infer X) => Promise<infer _R> ? (tx: X) => Promise<T> : never): Promise<T> {
  const run = chain.then(() => db.transaction(fn as never) as Promise<T>);
  chain = run.catch(() => undefined);
  return run;
}
