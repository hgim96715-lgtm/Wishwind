const VERSION = "v1";
const STATIC = `ww-static-${VERSION}`;
const PAGES = `ww-pages-${VERSION}`;
const OFFLINE = "/offline.html";
const PAGE_LIMIT = 40;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC).then((cache) => cache.addAll([OFFLINE])).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== STATIC && key !== PAGES).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data !== "unregister") return;
  event.waitUntil(
    (async () => {
      await self.registration.unregister();
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    })(),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length <= PAGE_LIMIT) return;
  await Promise.all(keys.slice(0, keys.length - PAGE_LIMIT).map((key) => cache.delete(key)));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin") || url.pathname.startsWith("/en/admin")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  if (request.mode !== "navigate") return;

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(PAGES);
          await cache.put(request, response.clone());
          await trim(cache);
        }
        return response;
      } catch {
        const cache = await caches.open(PAGES);
        const hit = await cache.match(request);
        if (hit) return hit;
        const offline = await caches.match(OFFLINE);
        return offline ?? Response.error();
      }
    })(),
  );
});
