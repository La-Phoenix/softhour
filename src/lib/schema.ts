import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

const now = () => new Date();

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceKobo: integer("price_kobo").notNull(),
  stock: integer("stock").notNull().default(1),
  category: text("category").notNull(),
  sizes: text("sizes", { mode: "json" }).$type<string[]>().notNull(),
  images: text("images", { mode: "json" }).$type<string[]>().notNull(),
  video: text("video"),
  status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
});

export const zones = sqliteTable("zones", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  feeKobo: integer("fee_kobo").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const settings = sqliteTable("settings", { key: text("key").primaryKey(), value: text("value").notNull() });

export const orders = sqliteTable(
  "orders",
  {
    seq: integer("seq").primaryKey({ autoIncrement: true }),
    reference: text("reference").notNull().unique(),
    accessToken: text("access_token").notNull(),
    status: text("status", { enum: ["new", "packed", "out", "delivered", "cancelled"] }).notNull().default("new"),
    paymentStatus: text("payment_status", { enum: ["pending", "paid", "failed"] }).notNull().default("pending"),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    method: text("method", { enum: ["delivery", "pickup"] }).notNull(),
    zoneName: text("zone_name").notNull().default(""),
    address: text("address").notNull().default(""),
    note: text("note").notNull().default(""),
    subtotalKobo: integer("subtotal_kobo").notNull(),
    deliveryKobo: integer("delivery_kobo").notNull(),
    totalKobo: integer("total_kobo").notNull(),
    needsReview: integer("needs_review", { mode: "boolean" }).notNull().default(false),
    stockHeld: integer("stock_held", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("orders_status_idx").on(t.status), index("orders_phone_idx").on(t.phone)],
);

export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderSeq: integer("order_seq").notNull().references(() => orders.seq, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  name: text("name").notNull(),
  image: text("image").notNull().default(""),
  size: text("size").notNull(),
  qty: integer("qty").notNull(),
  unitPriceKobo: integer("unit_price_kobo").notNull(),
});

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Zone = typeof zones.$inferSelect;
export const orderNo = (seq: number) => `SH-${1000 + seq}`;
export const seqFromNo = (no: string) => Number(no.replace(/^SH-/i, "")) - 1000;
