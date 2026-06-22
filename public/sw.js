// SevaSaathi service worker — lightweight offline-first shell caching.
// Strategy:
//  - App shell (HTML/JS/CSS/static assets): stale-while-revalidate
//  - Scheme data (/api/schemes): cache-first with revalidation (changes rarely)
//  - Everything else (POST/AI/TTS): network only (never cache writes/AI)
// Bump VERSION on each release so activate() purges the previous caches and
// clients pick up the new shell. (Navigations are network-first below, so an
// online user always gets fresh HTML even before a version bump.)
const VERSION = "sevasaathi-v2";
const SHELL_CACHE = `${VERSION}-shell`;
const DATA_CACHE = `${VERSION}-data`;
const SHELL_ASSETS = [
  "/",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.startsWith(VERSION))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept non-GET (writes, AI, TTS, ASR) — always go to network.
  if (req.method !== "GET") return;

  // Scheme data: cache-first + revalidate (great for 2G repeat visits).
  if (url.pathname.startsWith("/api/schemes")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Same-origin navigation/static assets: NETWORK-FIRST with cache fallback.
  // Online users always get the freshly-deployed shell (no stale HTML pointing
  // at purged JS chunks); offline users still get the last cached copy.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok && (req.mode === "navigate" || res.type === "basic")) {
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          const cached = await cache.match(req);
          return cached || (await caches.match("/")) || Response.error();
        }
      })
    );
  }
});
