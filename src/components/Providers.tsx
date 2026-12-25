"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { addItem, cartCount, cartSubtotal, removeItem, setQty, type CartItem } from "@/lib/cart";

type Theme = "light" | "dark" | "system";
type ThemeCtx = { theme: Theme; cycle: () => void };
type CartCtx = {
  items: CartItem[]; count: number; subtotal: number; open: boolean; notice: string; ready: boolean;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void; setQty: (k: Pick<CartItem, "productId" | "size">, q: number) => void;
  remove: (k: Pick<CartItem, "productId" | "size">) => void; clear: () => void; setOpen: (o: boolean) => void; refresh: () => Promise<void>;
};
const ThemeContext = createContext<ThemeCtx>({ theme: "light", cycle: () => {} });
const CartContext = createContext<CartCtx | null>(null);
export const useTheme = () => useContext(ThemeContext);
export const useCart = () => { const c = useContext(CartContext); if (!c) throw new Error("useCart outside provider"); return c; };

const applyTheme = (t: Theme) => {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#151010" : "#F9F0E3");
};

export function Providers({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const t = (localStorage.getItem("sh-theme") as Theme) || "light";
    setTheme(t); applyTheme(t);
    try { const raw = JSON.parse(localStorage.getItem("sh-cart-v1") || "[]"); if (Array.isArray(raw)) setItems(raw); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("sh-cart-v1", JSON.stringify(items)); }, [items, ready]);
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)"); const f = () => applyTheme("system");
    mq.addEventListener("change", f); return () => mq.removeEventListener("change", f);
  }, [theme]);
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === "sh-cart-v1" && e.newValue) try { setItems(JSON.parse(e.newValue)); } catch {} };
    window.addEventListener("storage", sync); return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  const cycle = useCallback(() => setTheme((t) => { const n: Theme = t === "light" ? "dark" : t === "dark" ? "system" : "light"; localStorage.setItem("sh-theme", n); applyTheme(n); return n; }), []);

  /** Re-check the bag against the shop: current prices, stock, and anything that has sold out. */
  const refresh = useCallback(async () => {
    const ids = [...new Set(items.map((i) => i.productId))]; if (!ids.length) return;
    try {
      const res = await fetch("/api/cart/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
      if (!res.ok) return;
      const { products } = (await res.json()) as { products: { id: string; slug: string; name: string; image: string; priceKobo: number; stock: number; sizes: string[] }[] };
      const map = new Map(products.map((p) => [p.id, p])); const removed: string[] = [];
      setItems((cur) => cur.flatMap((i) => {
        const p = map.get(i.productId);
        if (!p || p.stock <= 0 || !p.sizes.includes(i.size)) { removed.push(i.name); return []; }
        return [{ ...i, name: p.name, slug: p.slug, image: p.image, priceKobo: p.priceKobo, max: p.stock, qty: Math.min(i.qty, p.stock) }];
      }));
      setNotice(removed.length ? `${[...new Set(removed)].join(", ")} sold out and was removed from your bag.` : "");
    } catch {}
  }, [items]);

  const cart = useMemo<CartCtx>(() => ({
    items, count: cartCount(items), subtotal: cartSubtotal(items), open, notice, ready,
    add: (item, qty = 1) => { setItems((c) => addItem(c, item, qty)); setNotice(""); setOpen(true); },
    setQty: (k, q) => setItems((c) => setQty(c, k, q)), remove: (k) => setItems((c) => removeItem(c, k)),
    clear: () => setItems([]), setOpen, refresh,
  }), [items, open, notice, ready, refresh]);

  return <ThemeContext.Provider value={{ theme, cycle }}><CartContext.Provider value={cart}>{children}</CartContext.Provider></ThemeContext.Provider>;
}
