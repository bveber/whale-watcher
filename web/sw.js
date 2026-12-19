// Service worker: offline-first app shell (NFR-1).
//
// Strategy: stale-while-revalidate for same-origin GETs. Responses come from
// the cache immediately (never blocking on the network), and the cache is
// refreshed in the background, so a deploy shows up on the next launch.
//
// Bump CACHE_VERSION whenever PRECACHE_URLS changes (adding/removing files).
// The smoke test checks that every precached file exists.

const CACHE_VERSION = "v1";
const CACHE_NAME = `whale-watch-log-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("whale-watch-log-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Navigations (e.g. "/?source=homescreen") all resolve to the app shell.
      const cacheKey = request.mode === "navigate" ? "./index.html" : request;
      const cached = await cache.match(cacheKey, { ignoreSearch: request.mode === "navigate" });

      const refresh = fetch(request)
        .then((response) => {
          // Safari refuses to serve a cached redirect for a navigation.
          if (response.ok && !response.redirected) {
            cache.put(cacheKey, response.clone());
          }
          return response;
        })
        .catch(() => undefined);

      if (cached) {
        event.waitUntil(refresh);
        return cached;
      }
      return (await refresh) ?? Response.error();
    }),
  );
});
