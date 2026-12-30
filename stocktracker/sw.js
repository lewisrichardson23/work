const CACHE_NAME = "stocktracker-runtime-v2";
self.addEventListener("install", event => {
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("stocktracker-runtime-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;
  if (!url.pathname.startsWith("/work/")) return;
  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(fetch(new Request(event.request, { cache: "no-store" })));
    return;
  }
  event.respondWith((async () => {
    try {
      const fresh = await fetch(new Request(event.request, { cache: "reload" }));
      if (fresh.ok && (event.request.destination === "document" || ["style", "script"].includes(event.request.destination))) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, fresh.clone());
      }
      return fresh;
    } catch (error) {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      throw error;
    }
  })());
});