"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Share } from "./icons";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIPEvent; listeners.forEach((l) => l()); });
  window.addEventListener("appinstalled", () => { deferred = null; listeners.forEach((l) => l()); });
}
function useInstall() {
  const [, tick] = useState(0); const [ios, setIos] = useState(false); const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const f = () => tick((n) => n + 1); listeners.add(f);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent));
    setStandalone(matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    return () => { listeners.delete(f); };
  }, []);
  const can = !standalone && (!!deferred || ios);
  const install = async () => { if (deferred) { await deferred.prompt(); await deferred.userChoice; deferred = null; listeners.forEach((l) => l()); } };
  return { can, ios: ios && !deferred, install };
}

/** A friendly "add to home screen" bottom card. Shows once in a while, never on checkout or admin. */
export function InstallPrompt() {
  const { can, ios, install } = useInstall(); const path = usePathname(); const [show, setShow] = useState(false);
  useEffect(() => {
    if (!can || path.startsWith("/checkout") || path.startsWith("/admin")) { setShow(false); return; }
    const until = Number(localStorage.getItem("sh-install-dismissed") || 0); if (Date.now() < until) return;
    const t = setTimeout(() => setShow(true), 15000); return () => clearTimeout(t);
  }, [can, path]);
  if (!show) return null;
  const dismiss = () => { localStorage.setItem("sh-install-dismissed", String(Date.now() + 14 * 864e5)); setShow(false); };
  return (
    <div className="install pop" role="dialog" aria-label="Install the Soft Hour app">
      <p><b>Get the Soft Hour app</b>{ios ? <>Tap <Share size={14} /> then “Add to Home Screen”.</> : "Shop faster from your home screen."}</p>
      {!ios && <button onClick={async () => { await install(); dismiss(); }}>Install</button>}
      <button className="x" onClick={dismiss} aria-label="Dismiss">✕</button>
    </div>
  );
}

export function InstallLink() {
  const { can, ios, install } = useInstall(); const [help, setHelp] = useState(false);
  if (!can) return null;
  return <><button onClick={() => (ios ? setHelp((h) => !h) : install())} style={{ background: "none", border: 0, padding: "8px 0", fontSize: 14, textAlign: "left" }}>Get the app</button>
    {help && <p className="muted" style={{ fontSize: 13, margin: 0 }}>In Safari, tap Share, then “Add to Home Screen”.</p>}</>;
}
