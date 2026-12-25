export const CATEGORIES = [
  { slug: "tops", label: "Pyjama tops" },
  { slug: "shorts", label: "Shorts" },
  { slug: "pants", label: "Lounge pants" },
  { slug: "singlets", label: "Singlets" },
  { slug: "sets", label: "Pyjama sets" },
] as const;
export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export const SIZES = ["XS", "S", "M", "L", "XL"] as const;
export const ORDER_STATUSES = ["new", "packed", "out", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New", packed: "Packed", out: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled",
};
export const MAX_QTY_PER_LINE = 10;
export const RESERVATION_MINUTES = 30;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || "2349041567901";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const BRAND = {
  name: "Soft Hour",
  tagline: "Softness you can feel, comfort you can live in.",
  address: "GRA, Sagamu, Ogun State",
  instagram: "soft_hour.07",
  tiktok: "soft.hour6",
};
