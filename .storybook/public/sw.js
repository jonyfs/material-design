/* Service worker for the Storybook site. Hand written, no runtime dependencies.
   scripts/pwa-postbuild.mjs replaces the two placeholders below at build time. The strategy and
   its risks are documented in docs/pwa.md. */
importScripts('pwa-core.js');

const BUILD_ID = '__BUILD_ID__';
const PRECACHE = /*__PRECACHE__*/ [];

const core = self.PwaCore;
const names = core.cacheNames(BUILD_ID);
const scopeUrl = self.registration.scope;
const toUrl = (path) => new URL(path, scopeUrl).href;

self.addEventListener('install', (event) => {
  // No skipWaiting here: a new version waits until the page asks for it (see pwa-register.js),
  // so a running session is never swapped under the user.
  event.waitUntil(
    caches.open(names.shell).then((cache) => cache.addAll(PRECACHE.map((p) => new Request(toUrl(p), {cache: 'reload'})))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const all = await caches.keys();
      await Promise.all(core.staleCaches(all, BUILD_ID).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const kind = core.classify(req.url, scopeUrl, req.method, req.headers.has('range'));
  if (kind === 'bypass') return; // let the browser handle it: never cached, never intercepted
  event.respondWith(handle(kind, req));
});

async function put(cacheName, req, res) {
  if (!core.isCacheable(res.status, res.type) || res.redirected) return;
  const copy = res.clone(); // clone before any await: the caller hands the original to the browser
  const cache = await caches.open(cacheName);
  await cache.put(req, copy);
  if (cacheName === names.fonts) {
    const keys = await cache.keys();
    await Promise.all(core.overflow(keys, core.FONT_MAX_ENTRIES).map((k) => cache.delete(k)));
  }
}

async function cacheFirst(cacheName, req) {
  const hit = await caches.match(req, {cacheName});
  if (hit) return hit;
  // Precached entries live in the shell cache, runtime ones in the assets cache.
  const any = await caches.match(req);
  if (any) return any;
  const res = await fetch(req);
  await put(cacheName, req, res);
  return res;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

async function networkFirst(req, cacheName, ignoreSearch, offlineFallback) {
  // index.html and iframe.html?id=... differ only by query and share one body: keep one copy per path.
  const key = ignoreSearch ? stripSearch(req.url) : req;
  try {
    const res = await withTimeout(fetch(req), core.NETWORK_TIMEOUT_MS);
    // Only successful responses refresh the cache; a 404/500 must not replace a good copy.
    put(cacheName, key, res).catch(() => {});
    return res;
  } catch (err) {
    const hit = await caches.match(key);
    if (hit) return hit;
    if (offlineFallback) {
      const offline = await caches.match(toUrl('offline.html'));
      if (offline) return offline;
    }
    return Response.error();
  }
}

function stripSearch(href) {
  const u = new URL(href);
  u.search = '';
  u.hash = '';
  return u.href;
}

function handle(kind, req) {
  switch (kind) {
    case 'shell':
      return cacheFirst(names.shell, req);
    case 'asset':
      return cacheFirst(names.assets, req);
    case 'font':
      return cacheFirst(names.fonts, req);
    case 'document':
      return networkFirst(req, names.pages, true, req.mode === 'navigate' || req.destination === 'iframe');
    default:
      return networkFirst(req, names.pages, false, false);
  }
}
