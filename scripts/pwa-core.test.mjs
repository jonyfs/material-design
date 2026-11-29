import assert from 'node:assert/strict';
import {test} from 'node:test';

// pwa-core.js is a classic script that publishes globalThis.PwaCore (it is also importScripts()-ed by sw.js).
await import('../.storybook/public/pwa-core.js');
const core = globalThis.PwaCore;

const SCOPE = 'https://jonyfs.github.io/material-design/';
const ROOT_SCOPE = 'http://localhost:7907/';

test('cacheNames: versioned by build id, fonts unversioned, id sanitised', () => {
  const a = core.cacheNames('abc123-0f');
  assert.equal(a.shell, 'msb-shell-abc123-0f');
  assert.equal(a.assets, 'msb-assets-abc123-0f');
  assert.equal(a.pages, 'msb-pages-abc123-0f');
  assert.equal(a.fonts, core.cacheNames('other').fonts);
  assert.notEqual(core.cacheNames('v1').shell, core.cacheNames('v2').shell);
  assert.equal(core.cacheNames('a/b c').shell, 'msb-shell-abc');
  assert.equal(core.cacheNames('').shell, 'msb-shell-dev');
});

test('staleCaches: drops other builds of this app, keeps current and foreign caches', () => {
  const cur = core.cacheNames('new');
  const all = [cur.shell, cur.assets, cur.pages, cur.fonts, 'msb-shell-old', 'msb-assets-old', 'msb-fonts-v0', 'someone-elses'];
  assert.deepEqual(core.staleCaches(all, 'new'), ['msb-shell-old', 'msb-assets-old', 'msb-fonts-v0']);
});

test('scopeRelative: works under a sub path and at the root, null outside', () => {
  assert.equal(core.scopeRelative(SCOPE + 'assets/a.js', SCOPE), 'assets/a.js');
  assert.equal(core.scopeRelative(SCOPE, SCOPE), '');
  assert.equal(core.scopeRelative(ROOT_SCOPE + 'iframe.html?id=x', ROOT_SCOPE), 'iframe.html');
  assert.equal(core.scopeRelative('https://jonyfs.github.io/other/a.js', SCOPE), null);
  assert.equal(core.scopeRelative('https://evil.example/material-design/a.js', SCOPE), null);
});

test('classify: strategy per URL', () => {
  const c = (u, m = 'GET', r = false) => core.classify(u, SCOPE, m, r);
  assert.equal(c(SCOPE), 'document');
  assert.equal(c(SCOPE + 'index.html'), 'document');
  assert.equal(c(SCOPE + 'iframe.html?id=a&viewMode=story'), 'document');
  assert.equal(c(SCOPE + 'index.json'), 'data');
  assert.equal(c(SCOPE + 'manifests/components.json'), 'data');
  assert.equal(c(SCOPE + 'assets/iframe-abc.js'), 'asset');
  assert.equal(c(SCOPE + 'sb-manager/runtime.js'), 'live'); // fixed name, bytes change per build
  assert.equal(c(SCOPE + 'sb-addons/docs-1/manager-bundle.js'), 'live');
  assert.equal(c(SCOPE + 'pwa-register.js'), 'live');
  assert.equal(c(SCOPE + 'assets/material-symbols-outlined-x.woff2'), 'font');
  assert.equal(c(SCOPE + 'icons/icon-192.png'), 'shell');
  assert.equal(c(SCOPE + 'offline.html'), 'shell');
  assert.equal(c(SCOPE + 'sw.js'), 'bypass');
  assert.equal(c(SCOPE + 'assets/a.js', 'POST'), 'bypass');
  assert.equal(c(SCOPE + 'assets/a.js', 'GET', true), 'bypass');
  assert.equal(c('https://cdn.example/lib.js'), 'bypass');
  assert.equal(c('https://jonyfs.github.io/other/x.js'), 'bypass');
});

test('lookupCaches: only the current build plus the shared font cache', () => {
  const l = core.lookupCaches('B');
  assert.ok(l.every((n) => /-B$/.test(n) || n === core.FONT_CACHE));
  assert.ok(!l.some((n) => n.endsWith('-A')));
});

test('isCacheable: only complete same-origin 200s', () => {
  assert.equal(core.isCacheable(200, 'basic'), true);
  assert.equal(core.isCacheable(206, 'basic'), false);
  assert.equal(core.isCacheable(404, 'basic'), false);
  assert.equal(core.isCacheable(200, 'opaque'), false);
  assert.equal(core.isCacheable(200, 'cors'), false);
});

test('overflow: oldest keys beyond the cap', () => {
  assert.deepEqual(core.overflow(['a', 'b', 'c', 'd'], 2), ['a', 'b']);
  assert.deepEqual(core.overflow(['a'], 2), []);
});
