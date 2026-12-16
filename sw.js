// anthro-fieldkit service worker: caches the app shell so it opens offline
// and on very slow connections after the first visit.
const CACHE = "anthro-fieldkit-v1";
const SHELL = ["./", "index.html", "styles.css", "app.js", "redact.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Cache-first: the app makes no network requests of its own, so the cached shell is always enough.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((hit) => hit || fetch(event.request))
  );
});
