import { MAX_QTY_PER_LINE } from "./constants";

export type CartItem = { productId: string; slug: string; name: string; image: string; size: string; qty: number; priceKobo: number; max: number };
const same = (a: CartItem, b: Pick<CartItem, "productId" | "size">) => a.productId === b.productId && a.size === b.size;

export function addItem(items: CartItem[], item: Omit<CartItem, "qty">, qty = 1): CartItem[] {
  const i = items.findIndex((x) => same(x, item));
  const cap = Math.min(MAX_QTY_PER_LINE, Math.max(1, item.max));
  if (i === -1) return [...items, { ...item, qty: Math.min(qty, cap) }];
  return items.map((x, j) => (j === i ? { ...x, qty: Math.min(x.qty + qty, cap), max: item.max, priceKobo: item.priceKobo } : x));
}
export function setQty(items: CartItem[], key: Pick<CartItem, "productId" | "size">, qty: number): CartItem[] {
  return items.flatMap((x) => (!same(x, key) ? [x] : qty <= 0 ? [] : [{ ...x, qty: Math.min(qty, Math.min(MAX_QTY_PER_LINE, Math.max(1, x.max))) }]));
}
export const removeItem = (items: CartItem[], key: Pick<CartItem, "productId" | "size">) => setQty(items, key, 0);
export const cartCount = (items: CartItem[]) => items.reduce((n, x) => n + x.qty, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, x) => n + x.qty * x.priceKobo, 0);
