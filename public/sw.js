/* Soft Hour service worker: makes the shop installable and fast. It only caches static assets.
   Pages, checkout, orders, payments and admin always come from the network, so prices and stock are never stale. */
const VERSION = "sh-v1";
const PRECACHE = ["/offline", "/icons/icon-192.png", "/brand/logo.jpg"];
const NEVER = ["/api/", "/admin", "/checkout", "/order", "/pay", "/track"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin || NEVER.some((p) => url.pathname.startsWith(p))) return;
  if (req.mode === "navigate") { e.respondWith(fetch(req).catch(() => caches.match("/offline"))); return; }
  if (/^\/(_next\/static|brand|icons|_next\/image)/.test(url.pathname) || /\.(woff2?|png|jpg|webp|avif|svg)$/.test(url.pathname)) {
    e.respondWith(caches.open(VERSION).then(async (c) => { const hit = await c.match(req); const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
  }
});
