// Minimal service worker — just enough for Chrome/Android's "Add to Home
// Screen" installability check (a registered SW with a fetch handler),
// plus a light network-first cache so the app shell survives a flaky
// connection. Not a full offline-first strategy — see the in-app offline
// banner (src/components/shared/offline-banner.tsx) for the actual
// "you're offline" UX.
const CACHE_NAME = "wattspot-shell-v2";
const SHELL_ASSETS = ["/", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Only cache same-origin requests. Cross-origin ones (map tiles, in
  // particular) must pass straight through to the network: intercepting
  // them here would re-issue them as a fetch() from the service worker's
  // own execution realm, which is governed by whatever CSP the worker
  // script itself was served with — not the page's — and can fail even
  // when the page's own img-src/connect-src already allow the host.
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
