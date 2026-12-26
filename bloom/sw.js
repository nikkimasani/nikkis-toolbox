const cacheName = 'bloom-dusk-v20',
  root = self.registration.scope;
const files = [
  'index.html',
  'bloom.css',
  'core.js',
  'vault.js',
  'garden.js',
  'planner.js',
  'links.js',
  'start.js',
  'manifest.webmanifest',
  '192.png',
  '180.png',
  '512.png',
].map((f) => new URL(f, root).href);
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(files.map((f) => new Request(f, { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith('bloom-dusk-') && k !== cacheName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  url.search = '';
  const key = url.href === root ? files[0] : url.href;
  if (e.request.method !== 'GET' || !files.includes(key)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(e.request);
        if (response.ok && !response.redirected) await cache.put(key, response.clone());
        return response;
      } catch {
        return (await cache.match(key)) || Response.error();
      }
    })(),
  );
});
