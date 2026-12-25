"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bag, Grid, Home, Truck } from "@/components/icons";

const ITEMS = [{ href: "/admin", label: "Dashboard", Icon: Home }, { href: "/admin/orders", label: "Orders", Icon: Bag }, { href: "/admin/products", label: "Products", Icon: Grid }, { href: "/admin/delivery", label: "Delivery", Icon: Truck }];
export function AdminNav({ newCount, variant }: { newCount: number; variant: "side" | "tabs" }) {
  const path = usePathname();
  return <>{ITEMS.map(({ href, label, Icon }) => {
    const cur = href === "/admin" ? path === "/admin" : path.startsWith(href);
    return <Link key={href} href={href} aria-current={cur ? "page" : undefined}><Icon size={variant === "side" ? 18 : 22} />{label}
      {label === "Orders" && newCount > 0 && <span className="badge" style={variant === "side" ? { position: "static", marginLeft: "auto" } : undefined}>{newCount}</span>}</Link>;
  })}</>;
}
