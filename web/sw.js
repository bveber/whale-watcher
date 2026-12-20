// Service worker: offline-first app shell (NFR-1).
//
// Strategy: stale-while-revalidate for same-origin GETs. Responses come from
// the cache immediately (never blocking on the network), and the cache is
// refreshed in the background, so a deploy shows up on the next launch.
//
// Bump CACHE_VERSION whenever PRECACHE_URLS changes (adding/removing files).
// The smoke test checks that every precached file exists.
//
// PR previews (…/pr-preview/pr-N/) share this origin with the live app, so:
//   - cache names include this worker's scope, and each worker only cleans
//     up its own caches;
//   - the live app's worker (whose scope contains the previews) ignores
//     requests under pr-preview/ so it never serves the live app for them.

const CACHE_VERSION = "v7";
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const CACHE_PREFIX = `whale-watch-log:${SCOPE_PATH}:`;
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const LEGACY_CACHE_PREFIX = "whale-watch-log-"; // spec 002 naming, pre-scoping

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/app.js",
  "./js/cloud/auth.js",
  "./js/cloud/firestore.js",
  "./js/cloud/http.js",
  "./js/cloud/sync.js",
  "./js/config/behaviors.js",
  "./js/config/boats.js",
  "./js/config/cloud.js",
  "./js/config/map.js",
  "./js/config/crew.js",
  "./js/crew-fields.js",
  "./js/db.js",
  "./js/dom.js",
  "./js/event-editor.js",
  "./js/location.js",
  "./js/router.js",
  "./js/safety.js",
  "./js/screens/backup.js",
  "./js/screens/home.js",
  "./js/screens/logging.js",
  "./js/screens/map.js",
  "./js/screens/review.js",
  "./js/screens/setup.js",
  "./js/trip-extras.js",
  "./js/trips.js",
  "./js/ui.js",
  "./js/wakelock.js",
  "./vendor/leaflet/LICENSE",
  "./vendor/leaflet/leaflet.css",
  "./vendor/leaflet/leaflet.js",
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
            .filter((key) => (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) || key.startsWith(LEGACY_CACHE_PREFIX))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith(`${SCOPE_PATH}pr-preview/`)
  ) {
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
