"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart, useTheme } from "./Providers";
import { Auto, Bag, Close, Grid, Home, Menu, Moon, Sun, Truck } from "./icons";

const NAV = [{ href: "/shop", label: "Shop" }, { href: "/track", label: "Track order" }, { href: "/policies", label: "Delivery & returns" }];

export function Header() {
  const path = usePathname(); const { count, setOpen } = useCart(); const { theme, cycle } = useTheme(); const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; }, [menu]);
  const label = theme === "light" ? "Theme: light. Switch to dark" : theme === "dark" ? "Theme: dark. Switch to system" : "Theme: system. Switch to light";
  return (
    <>
      <header className="hdr"><div className="wrap">
        <div className="left"><button className="ib" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu /></button>
          <nav className="nav" aria-label="Main">{NAV.map((n) => <Link key={n.href} href={n.href} className="t" aria-current={path === n.href ? "page" : undefined}>{n.label}</Link>)}</nav></div>
        <Link href="/" className="logo" aria-label="Soft Hour home"><span className="sc">Soft</span><span className="h">Hour</span></Link>
        <div className="right">
          <button className="ib" onClick={cycle} aria-label={label} title={label}>{theme === "light" ? <Sun /> : theme === "dark" ? <Moon /> : <Auto />}</button>
          <button className="ib" onClick={() => setOpen(true)} aria-label={`Open bag, ${count} items`}><Bag />{count > 0 && <span className="badge" data-testid="bag-count">{count}</span>}</button>
        </div></div></header>
      <div className={"sheet" + (menu ? " open" : "")} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!menu}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <span className="logo"><span className="sc">Soft</span><span className="h">Hour</span></span><button className="ib" aria-label="Close menu" onClick={() => setMenu(false)}><Close /></button></div>
        <Link className="big" href="/" tabIndex={menu ? 0 : -1}>Home</Link>{NAV.map((n) => <Link key={n.href} className="big" href={n.href} tabIndex={menu ? 0 : -1}>{n.label}</Link>)}
        <p className="hand" style={{ marginTop: "auto", fontSize: 32, marginBottom: 0 }}>Good outfits for lazy days <span className="pk beat">♥</span></p>
      </div>
    </>
  );
}

export function TabBar() {
  const path = usePathname(); const { count, setOpen } = useCart();
  if (path.startsWith("/product") || path.startsWith("/checkout") || path.startsWith("/pay")) return null;
  const cur = (p: string) => (p === "/" ? path === "/" : path.startsWith(p)) ? "page" : undefined;
  return (
    <nav className="tabs" aria-label="App navigation">
      <Link href="/" aria-current={cur("/")}><Home />Home</Link>
      <Link href="/shop" aria-current={cur("/shop")}><Grid />Shop</Link>
      <button onClick={() => setOpen(true)} aria-label={`Bag, ${count} items`}><Bag />Bag{count > 0 && <span className="badge" style={{ top: 6, right: "calc(50% - 26px)" }}>{count}</span>}</button>
      <Link href="/track" aria-current={cur("/track")}><Truck />Track</Link>
    </nav>
  );
}
