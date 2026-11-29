/* Pure helpers shared by sw.js (via importScripts) and the unit tests. No DOM, no service worker
   globals: everything here takes plain values so it can be tested under node. */
(function (root) {
  var PREFIX = 'msb';
  var FONT_CACHE = PREFIX + '-fonts-v1';
  var FONT_EXT = /\.(woff2?|ttf|otf)$/i;
  var STATIC_DIRS = ['assets/', 'sb-manager/', 'sb-addons/', 'sb-common-assets/'];
  var DOCUMENTS = ['', 'index.html', 'iframe.html'];
  var SHELL_FILES = ['offline.html', 'manifest.webmanifest', 'pwa-register.js', 'pwa-core.js', 'favicon.svg'];

  /** Cache names for one build. Everything but the font cache is versioned by the build id. */
  function cacheNames(buildId) {
    var id = String(buildId || 'dev').replace(/[^A-Za-z0-9._-]/g, '');
    return {shell: PREFIX + '-shell-' + id, assets: PREFIX + '-assets-' + id, pages: PREFIX + '-pages-' + id, fonts: FONT_CACHE};
  }

  /** Caches owned by this app that are not part of the current build: delete them on activate. */
  function staleCaches(allNames, buildId) {
    var keep = cacheNames(buildId);
    var keepSet = {};
    Object.keys(keep).forEach(function (k) { keepSet[keep[k]] = true; });
    return allNames.filter(function (n) { return n.indexOf(PREFIX + '-') === 0 && !keepSet[n]; });
  }

  /** Path of `url` relative to the service worker scope, or null when outside the scope or cross-origin. */
  function scopeRelative(url, scope) {
    var u = new URL(url);
    var s = new URL(scope);
    if (u.origin !== s.origin) return null;
    if (u.pathname.indexOf(s.pathname) !== 0) return null;
    return u.pathname.slice(s.pathname.length);
  }

  /**
   * Which strategy handles a request.
   * bypass: do not touch (non-GET, cross-origin, outside scope, range requests)
   * document: network first with timeout, then cache (ignoring the query), then offline.html
   * data: network first with timeout, then cache (index.json, manifests)
   * asset: cache first (build-versioned cache, so safe to keep)
   * font: cache first in the capped, unversioned font cache
   * shell: cache first (precached)
   */
  function classify(url, scope, method, hasRange) {
    if (method && method !== 'GET') return 'bypass';
    if (hasRange) return 'bypass';
    var rel = scopeRelative(url, scope);
    if (rel === null || rel === 'sw.js') return 'bypass'; // sw.js must always come from the network
    if (FONT_EXT.test(rel)) return 'font';
    if (DOCUMENTS.indexOf(rel) !== -1) return 'document';
    if (SHELL_FILES.indexOf(rel) !== -1 || rel.indexOf('icons/') === 0 || rel.indexOf('screenshots/') === 0) return 'shell';
    for (var i = 0; i < STATIC_DIRS.length; i++) if (rel.indexOf(STATIC_DIRS[i]) === 0) return 'asset';
    return 'data';
  }

  /** Only complete, same-origin, successful responses are worth storing (never 206, opaque or errors). */
  function isCacheable(status, type) {
    return status === 200 && (type === 'basic' || type === 'default');
  }

  /** Keys to delete so that at most `max` remain, oldest first (cache keys are in insertion order). */
  function overflow(keys, max) {
    return keys.length > max ? keys.slice(0, keys.length - max) : [];
  }

  var api = {
    cacheNames: cacheNames,
    staleCaches: staleCaches,
    scopeRelative: scopeRelative,
    classify: classify,
    isCacheable: isCacheable,
    overflow: overflow,
    FONT_CACHE: FONT_CACHE,
    FONT_MAX_ENTRIES: 8,
    NETWORK_TIMEOUT_MS: 4000,
  };
  root.PwaCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
