const CACHE_NAME = 'toolbox-portfolio-v10';

const STATIC_ASSETS = [
  '/manifest.json',
  '/icon-192.svg',
  '/icon-512.svg',
  '/icon-maskable.svg',
];

function updateLauncher(html) {
  let next = String(html)
    .replace('href="https://hobonichi-planner.vercel.app" data-key="" data-open="newtab"', 'href="https://hobonichi-planner.vercel.app" data-key=""');

  next = next.replace(/Meeting App/g, 'Recapp').replace(/Meeting Notes/g, 'Recapp').replace(/Said and Done/g, 'Recapp');

  if (!next.includes('.card.wtm{')) {
    next = next.replace(
      '.card.hobonichi{--accent:#c9506b;--card-bg:#1c0f13}',
      '.card.hobonichi{--accent:#c9506b;--card-bg:#1c0f13}.card.wtm{--accent:#f472b6;--card-bg:#180d16}'
    );
  }

  if (!next.includes('class="card wtm"')) {
    const card = '<a class="card wtm" href="https://wtm-whats-the-move-cloudflare.pages.dev/" data-key="" target="_blank" rel="noopener"><div class="card-top"><span class="card-num">No. 18</span><span class="card-glyph">WTM</span></div><div class="card-body"><div class="card-name">What’s the Move</div><p class="card-desc">Greater Houston event discovery, smart recommendations, RSVP planning, maps, and Nikki’s Social Calendar.</p><span class="card-cta">Open WTM <span class="arrow">→</span></span></div></a>';
    next = next.replace('</main>', card + '\n</main>');
  }

  return next;
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
      // reload any open toolbox window so it switches to this version right away
      .then(() => self.clients.matchAll({ type: 'window' })).then(ws => ws.forEach(w => { try { w.navigate(w.url); } catch (_) {} }))
  );
});

self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) return;
  // Recapp has its own offline support under /recapp/; never treat its pages as the toolbox.
  if (url.pathname === '/recapp' || url.pathname.startsWith('/recapp/')) return;
  // The Book Nook runs under /reader/ the same way, for the same reason.
  if (url.pathname === '/reader' || url.pathname.startsWith('/reader/')) return;

  const accept = e.request.headers.get('accept') || '';
  const isNavigation = e.request.mode === 'navigate' || accept.includes('text/html');
  if (isNavigation || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    e.respondWith(
      // fetch the plain URL: Safari rejects re-fetching a navigation request with options, which showed the offline message
      fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).catch(() => fetch(e.request)).then(async resp => {
        if (!resp.ok) return resp;
        const html = updateLauncher(await resp.text());
        const headers = new Headers(resp.headers);
        headers.set('content-type', 'text/html; charset=utf-8');
        headers.set('cache-control', 'no-store');
        const updated = new Response(html, { status: resp.status, statusText: resp.statusText, headers });
        caches.open(CACHE_NAME).then(cache => cache.put('/index.html', updated.clone()));
        return updated;
      }).catch(() =>
        caches.match('/index.html').then(cached =>
          cached || new Response('Toolbox needs a connection for first load.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        )
      )
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return resp;
      });
    })
  );
});
