// Keeps the app working offline. File names contain a hash of their content, so cached files never go stale;
// the page itself is always fetched fresh when there is a connection.
const CACHE = 'koalander-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const page = await fetch('/', { cache: 'no-cache' });
      const html = await page.clone().text();
      await cache.put('/', page);
      await cache.addAll([...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((match) => match[1]));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch('/').then(
        (response) => {
          if (response.ok) event.waitUntil(caches.open(CACHE).then((cache) => cache.put('/', response.clone())));
          return response.clone();
        },
        () => caches.match('/'),
      ),
    );
    return;
  }
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (!response.ok) return response;
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
          return response;
        }),
    ),
  );
});
