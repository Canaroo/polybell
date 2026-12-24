// Polybell service worker. The two placeholders are filled in by vite.config.ts.
const PREFIX = 'polybell-';
const CACHE = PREFIX + "38288d2dcc15";
const FILES = ["./","manifest.json","assets/index-DGGGGGAn.css","assets/index-6gILvuK5.js","index.html","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/maskable-512.png"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Cache first: everything the game needs is precached, so it starts instantly.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Many hosts send "Vary: Origin", which would otherwise make cached scripts miss.
      const hit = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreVary: true });
      return hit || fetch(request);
    }),
  );
});
