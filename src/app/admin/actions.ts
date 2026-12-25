"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { products, settings, zones } from "@/lib/schema";
import { checkAdminPassword } from "@/lib/password";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/adminAuth";
import { clientIp, rateLimit, rateLimitReset } from "@/lib/rateLimit";
import { OrderError, setOrderStatus } from "@/lib/orders";
import { publishableProductSchema } from "@/lib/validation";
import { getProductById, uniqueSlug } from "@/lib/catalog";
import { toKobo } from "@/lib/money";
import { orderNo } from "@/lib/schema";
import type { OrderStatus } from "@/lib/constants";

export type FormState = { error?: string; errors?: Record<string, string> };

export async function login(_p: FormState, form: FormData): Promise<FormState> {
  const ip = clientIp(await headers());
  if (!rateLimit("login:" + ip, 5, 15 * 60_000)) return { error: "Too many attempts. Try again in 15 minutes." };
  const ok = checkAdminPassword(String(form.get("password") ?? ""));
  if (!ok) return { error: "That password isn't right." };
  rateLimitReset("login:" + ip);
  await startAdminSession(); redirect("/admin");
}
export async function logout() { await endAdminSession(); redirect("/admin/login"); }

export async function changeOrderStatus(seq: number, to: OrderStatus) {
  await requireAdmin();
  let flash = "";
  try { await setOrderStatus(seq, to); } catch (e) { if (e instanceof OrderError) flash = e.message; else throw e; }
  revalidatePath("/admin", "layout"); redirect(`/admin/orders?o=${orderNo(seq)}${flash ? "&msg=" + encodeURIComponent(flash) : ""}`);
}

export async function togglePublish(id: string) {
  await requireAdmin(); const p = await getProductById(id); if (!p) return;
  if (p.status === "draft" && p.images.length === 0) redirect("/admin/products?msg=" + encodeURIComponent("Add at least one photo before publishing."));
  await getDb().update(products).set({ status: p.status === "published" ? "draft" : "published" }).where(eq(products.id, id));
  revalidatePath("/", "layout"); redirect("/admin/products");
}
export async function deleteProduct(id: string) {
  await requireAdmin(); await getDb().delete(products).where(eq(products.id, id));
  revalidatePath("/", "layout"); redirect("/admin/products?msg=" + encodeURIComponent("Product deleted."));
}

export async function saveProduct(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? ""); const intent = form.get("intent");
  let images: string[] = []; try { images = JSON.parse(String(form.get("images") ?? "[]")); } catch {}
  const raw = {
    name: form.get("name"), description: form.get("description") ?? "", price: form.get("price"), stock: form.get("stock"), category: form.get("category"),
    sizes: form.getAll("sizes"), images, video: String(form.get("video") ?? "") || null, status: intent === "publish" ? "published" : "draft",
  };
  const r = publishableProductSchema.safeParse(raw);
  if (!r.success) return { error: "Please fix the highlighted fields.", errors: Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const d = r.data; const db = getDb();
  const values = { name: d.name, description: d.description, priceKobo: toKobo(d.price), stock: d.stock, category: d.category, sizes: d.sizes as string[], images: d.images, video: d.video ?? null, status: d.status };
  if (id) { await db.update(products).set({ ...values, slug: await uniqueSlug(d.name, db, id) }).where(eq(products.id, id)); }
  else await db.insert(products).values({ id: crypto.randomUUID(), slug: await uniqueSlug(d.name, db), ...values });
  revalidatePath("/", "layout");
  redirect("/admin/products?msg=" + encodeURIComponent(d.status === "published" ? "Product published." : "Saved as draft."));
}

const feeNaira = z.coerce.number().min(0).max(1_000_000);
export async function saveZone(id: string, form: FormData) {
  await requireAdmin(); const name = String(form.get("name") ?? "").trim(); const fee = feeNaira.safeParse(form.get("fee"));
  if (!name || !fee.success) redirect("/admin/delivery?msg=" + encodeURIComponent("Enter a name and a valid fee."));
  await getDb().update(zones).set({ name, feeKobo: toKobo(fee.data), active: form.get("active") === "on" }).where(eq(zones.id, id));
  revalidatePath("/", "layout"); redirect("/admin/delivery?msg=" + encodeURIComponent("Saved."));
}
export async function addZone(form: FormData) {
  await requireAdmin(); const name = String(form.get("name") ?? "").trim(); const fee = feeNaira.safeParse(form.get("fee"));
  if (!name || !fee.success) redirect("/admin/delivery?msg=" + encodeURIComponent("Enter a name and a valid fee."));
  await getDb().insert(zones).values({ id: crypto.randomUUID(), name, feeKobo: toKobo(fee.data), sort: 99 });
  revalidatePath("/", "layout"); redirect("/admin/delivery?msg=" + encodeURIComponent("Area added."));
}
export async function deleteZone(id: string) { await requireAdmin(); await getDb().delete(zones).where(eq(zones.id, id)); revalidatePath("/", "layout"); redirect("/admin/delivery?msg=" + encodeURIComponent("Area removed.")); }
export async function saveSettings(form: FormData) {
  await requireAdmin(); const db = getDb();
  const wa = String(form.get("whatsapp") ?? "").replace(/\D/g, ""); const pickup = String(form.get("pickupAddress") ?? "").trim();
  if (wa && !/^234\d{10}$/.test(wa)) redirect("/admin/delivery?msg=" + encodeURIComponent("WhatsApp number must look like 2349041567901."));
  for (const [key, value] of [["whatsapp", wa], ["pickupAddress", pickup]] as const) if (value) await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  revalidatePath("/", "layout"); redirect("/admin/delivery?msg=" + encodeURIComponent("Settings saved."));
}
