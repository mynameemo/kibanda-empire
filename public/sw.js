// Kibanda Empire offline support.
// Opening the game: get the newest version from the internet; if offline (or very slow), use the saved copy.
// Icons and other files: serve the saved copy and refresh it in the background.
const CACHE = "kibanda-20261130124407"; // stamped by tools/deploy.mjs
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  // shop checks, update checks and analytics always go to the network
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.endsWith("/version.json")) return;

  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await Promise.race([fetch(req, { cache: "no-store" }), timeout(4000)]);
        if (r.ok) c.put("./", r.clone());
        return r;
      } catch (err) {
        return (await c.match("./")) || (await c.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
