import { z } from "zod";
import { CATEGORIES, MAX_QTY_PER_LINE, SIZES } from "./constants";
import { normalizePhone } from "./phone";

const phone = z.string().trim().refine((v) => normalizePhone(v) !== null, "Enter a Nigerian number, e.g. 0801 234 5678.").transform((v) => normalizePhone(v)!);

export const cartLineSchema = z.object({
  productId: z.string().min(1),
  size: z.string().min(1).max(8),
  qty: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name.").max(80),
    phone,
    email: z.string().trim().toLowerCase().email("Enter a valid email so we can send your receipt.").max(120),
    method: z.enum(["delivery", "pickup"]),
    zoneId: z.string().optional(),
    address: z.string().trim().max(300).optional().default(""),
    note: z.string().trim().max(300).optional().default(""),
    items: z.array(cartLineSchema).min(1, "Your bag is empty.").max(20),
    hp_trap: z.string().max(0).optional(), // honeypot: real people leave this empty
  })
  .superRefine((v, ctx) => {
    if (v.method === "delivery") {
      if (v.address.length < 8) ctx.addIssue({ code: "custom", path: ["address"], message: "Add your full delivery address." });
      if (!v.zoneId) ctx.addIssue({ code: "custom", path: ["zoneId"], message: "Choose where we are delivering to." });
    }
  });
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutRaw = z.input<typeof checkoutSchema>;

const slugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
export const productSchema = z.object({
  name: z.string().trim().min(2, "Add a name.").max(100),
  description: z.string().trim().max(1500).default(""),
  price: z.coerce.number({ message: "Enter a price." }).positive("Enter a price.").max(10_000_000),
  stock: z.coerce.number().int().min(0).max(999).default(1),
  category: z.enum(slugs),
  sizes: z.array(z.enum(SIZES)).min(1, "Pick at least one size."),
  images: z.array(z.string().min(1)).max(10),
  video: z.string().max(500).nullable().optional(),
  status: z.enum(["draft", "published"]),
});
/** A product can only go live with at least one photo. Enforced on the server, not just in the form. */
export const publishableProductSchema = productSchema.refine((p) => p.status === "draft" || p.images.length >= 1, {
  path: ["images"],
  message: "Add at least one photo before publishing.",
});

export const trackSchema = z.object({ no: z.string().trim().toUpperCase().regex(/^SH-\d{4,}$/, "Order numbers look like SH-1042."), phone });
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "item";
