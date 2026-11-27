/* Cali Valley Bots service worker (v2.2, installable app).
   - App shell (page, bundle, icons, manifest) is cached so the app opens fast and offline.
   - The page itself is network-first, so a new release shows up on the next open.
   - /api/ (Sync) is network-only: never cached, so Sync always reads and writes live data.
   - Requests to other sites (AI providers, GitHub, fonts) are not touched at all:
     the service worker never sees, stores or replays an AI call or a key. */
const CACHE = "cvb-shell-__CACHE_VERSION__";
const SHELL = ["/", "/manifest.webmanifest", "/favicon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"].concat(__PRECACHE__);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("cvb-shell-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // AI providers, GitHub, fonts: straight to the network
  if (url.pathname.startsWith("/api/")) return;              // Sync: always live, never cached

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("/", copy)); } return res; })
        .catch(() => caches.match("/").then(r => r || Response.error()))
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {                 // hashed, never change: cache first
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  event.respondWith(                                         // icons, manifest: cache, refresh in background
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
      return hit || net;
    })
  );
});
