// Kibanda Empire offline support.
// Opening the game: get the newest version from the internet; if offline (or very slow), use the saved copy.
// Icons and other files: serve the saved copy and refresh it in the background.
const CACHE = "kibanda-20261202143413"; // stamped by tools/deploy.mjs
// Note: no "./index.html" here. Cloudflare redirects it to "./", and saving the same page twice made the whole install fail.
const ASSETS = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

// Save each file on its own, so one failed download can never stop the offline/update system from installing.
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
    await self.skipWaiting();
  })());
});
// When a new version takes over, reload any open game windows so they switch to it straight away.
// This also rescues old copies of the game that have no update button. Not done on the very first install.
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    if (old.length) for (const c of await self.clients.matchAll({ type: "window" })) { try { await c.navigate(c.url); } catch (err) {} }
  })());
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
        if (r.ok) c.put("./", r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return (await c.match("./")) || Response.error();
      }
    })());
    return;
  }

  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => hit);
    return hit || net;
  }));
});
