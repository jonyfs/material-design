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
  event.respondWith(handle(kind, req, event));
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

// Reads only this build's caches. caches.match() would also read other builds' caches, and unhashed
// files such as sb-manager/runtime.js would then come from an older build than the page.
async function matchCurrent(key) {
  for (const name of core.lookupCaches(BUILD_ID)) {
    if (!(await caches.has(name))) continue;
    const hit = await (await caches.open(name)).match(key);
    if (hit) return hit;
  }
  return undefined;
}

async function cacheFirst(cacheName, req) {
  const hit = await matchCurrent(req);
  if (hit) return hit;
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

// Network first. Requests bypass the HTTP cache (`no-cache` revalidates): Pages sends max-age=600, so a
// default fetch could return the previous build's index.html or iframe.html for ten minutes and pair
// it with the wrong hashed chunks.
async function networkFirst(event, cacheName, ignoreSearch, offlineFallback) {
  const req = event.request;
  // index.html and iframe.html?id=... differ only by query and share one body: keep one copy per path.
  const key = ignoreSearch ? stripSearch(req.url) : req;
  const network = fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'});
  network.catch(() => {}); // a late rejection after the timeout must not be reported as unhandled
  let res;
  try {
    res = await withTimeout(network, core.NETWORK_TIMEOUT_MS);
  } catch (err) {
    const hit = await matchCurrent(key);
    if (err && err.message === 'timeout') {
      if (hit) {
        // Slow network and we have a copy: answer now, refresh the copy when the network does answer.
        // waitUntil: otherwise the browser may stop the worker, or activate the next one, with the refresh half done.
        event.waitUntil(network.then((late) => put(cacheName, key, late)).catch(() => {}));
        return hit;
      }
      // Slow network and nothing cached: keep waiting for the real answer instead of failing a
      // request the network would have served.
      try {
        res = await network;
      } catch (e) {
        return fallback(null, offlineFallback);
      }
    } else {
      return fallback(hit, offlineFallback);
    }
  }
  if (res.status >= 500) {
    // The origin is up but broken: prefer this build's copy when we have one.
    const hit = await matchCurrent(key);
    if (hit) return hit;
  }
  // Only successful responses refresh the cache; a 404/500 must not replace a good copy.
  put(cacheName, key, res).catch(() => {});
  return res;
}

async function fallback(hit, offlineFallback) {
  if (hit) return hit;
  if (offlineFallback) {
    const offline = await matchCurrent(toUrl('offline.html'));
    if (offline) return offline;
  }
  return Response.error();
}

function stripSearch(href) {
  const u = new URL(href);
  u.search = '';
  u.hash = '';
  return u.href;
}

function handle(kind, req, event) {
  switch (kind) {
    case 'shell':
      return cacheFirst(names.shell, req);
    case 'asset':
      return cacheFirst(names.assets, req);
    case 'font':
      return cacheFirst(names.fonts, req);
    case 'live':
      return networkFirst(event, names.shell, false, false);
    case 'document':
      return networkFirst(event, names.pages, true, req.mode === 'navigate' || req.destination === 'iframe');
    default:
      return networkFirst(event, names.pages, false, req.mode === 'navigate');
  }
}
