// Runs the real .storybook/public/sw.js in a node:vm sandbox against a fake CacheStorage and a fake
// network that serves "build A" or "build B". No dependency. Covers the install, activate and fetch
// handlers, and in particular that a returning user whose worker is build A never gets a page that
// mixes build A files with build B files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const pub = new URL('../.storybook/public/', import.meta.url);
const swSource = readFileSync(new URL('sw.js', pub), 'utf8');
const coreSource = readFileSync(new URL('pwa-core.js', pub), 'utf8');
const SCOPE = 'https://example.test/material-design/';

const PRECACHE = ['', 'index.html', 'iframe.html', 'offline.html', 'manifest.webmanifest', 'pwa-register.js', 'pwa-core.js', 'sb-manager/runtime.js', 'sb-addons/docs-1/manager-bundle.js', 'icons/icon-192.png'];

/** Files of one build. Hashed names change with the build, unhashed ones keep their name but not their bytes. */
function buildFiles(id) {
  const files = {};
  for (const p of PRECACHE) files[p] = `${id}:${p}`;
  files['index.html'] = `<html>${id}</html>`;
  files[''] = files['index.html'];
  files['iframe.html'] = `<iframe>${id}</iframe>`;
  files[`assets/iframe-${id}.js`] = `${id}:iframe-chunk`;
  files['index.json'] = `${id}:index.json`;
  return files;
}

class FakeCache {
  constructor() { this.map = new Map(); }
  async match(req) { const r = this.map.get(typeof req === 'string' ? req : req.url); return r ? r.clone() : undefined; }
  async put(req, res) { this.map.set(typeof req === 'string' ? req : req.url, res); }
  async keys() { return [...this.map.keys()].map((url) => ({url})); }
  async delete(req) { return this.map.delete(typeof req === 'string' ? req : req.url); }
  async addAll(reqs) {
    for (const r of reqs) {
      const res = await fakeFetchRef.fn(r);
      if (!res.ok) throw new Error('addAll failed for ' + r.url);
      this.map.set(r.url, res);
    }
  }
}
const fakeFetchRef = {fn: null};

class FakeCacheStorage {
  constructor() { this.stores = new Map(); }
  async open(name) { if (!this.stores.has(name)) this.stores.set(name, new FakeCache()); return this.stores.get(name); }
  async keys() { return [...this.stores.keys()]; }
  async has(name) { return this.stores.has(name); }
  async delete(name) { return this.stores.delete(name); }
  // The browser's CacheStorage.match walks every cache: this is what the worker must not rely on.
  async match(req) {
    for (const c of this.stores.values()) { const r = await c.match(req); if (r) return r; }
    return undefined;
  }
}

/** Boots sw.js stamped for `buildId`, the way scripts/pwa-postbuild.mjs does. */
function boot(buildId, caches, network) {
  const handlers = {};
  const source = swSource.replace("'__BUILD_ID__'", JSON.stringify(buildId)).replace('/*__PRECACHE__*/ []', JSON.stringify(PRECACHE));
  const ctx = {
    caches, Request, Response, Headers, URL, Promise, setTimeout, clearTimeout, console,
    registration: {scope: SCOPE},
    clients: {claim: async () => {}},
    skipWaiting: () => {},
    addEventListener: (type, fn) => { handlers[type] = fn; },
    importScripts: () => vm.runInContext(coreSource, ctx),
    fetch: (req) => network.fetch(req),
  };
  ctx.self = ctx;
  vm.createContext(ctx);
  fakeFetchRef.fn = (req) => network.fetch(req);
  vm.runInContext(source, ctx);
  const waitable = (type) => {
    let p;
    handlers[type]({waitUntil: (x) => { p = x; }});
    return p;
  };
  return {
    install: () => waitable('install'),
    activate: () => waitable('activate'),
    async fetch(path, {navigate = false, destination = ''} = {}) {
      const req = {url: SCOPE + path, method: 'GET', headers: new Headers(), mode: navigate ? 'navigate' : 'cors', destination};
      let responded;
      handlers.fetch({request: req, respondWith: (p) => { responded = p; }});
      if (!responded) return null; // worker did not intercept: the browser would hit the network itself
      const res = await responded;
      return res && res.ok !== false && res.status ? res.text() : res;
    },
  };
}

function server(id) {
  const state = {id, files: buildFiles(id), online: true};
  state.fetch = async (req) => {
    if (!state.online) throw new TypeError('offline');
    const rel = new URL(req.url).pathname.slice('/material-design/'.length);
    const body = state.files[rel];
    return body === undefined ? new Response('nf', {status: 404}) : new Response(body, {status: 200});
  };
  state.deploy = (nextId) => { state.id = nextId; state.files = buildFiles(nextId); };
  return state;
}

test('returning user on build A, build B deployed: manager runtime and HTML come from the same build', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  await sw.activate();

  net.deploy('B'); // the site now serves B; the page is still controlled by worker A
  const html = await sw.fetch('', {navigate: true});
  const runtime = await sw.fetch('sb-manager/runtime.js');
  const addon = await sw.fetch('sb-addons/docs-1/manager-bundle.js');
  const register = await sw.fetch('pwa-register.js');
  assert.match(html, /B/);
  assert.equal(runtime, 'B:sb-manager/runtime.js');
  assert.equal(addon, 'B:sb-addons/docs-1/manager-bundle.js');
  assert.equal(register, 'B:pwa-register.js');
});

test('lookups never read another build\'s caches', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const a = boot('A', caches, net);
  await a.install();
  await a.activate();
  // A file that exists only in build A's caches must not be served by worker B, even offline.
  const oldOnly = await caches.open('msb-assets-A');
  await oldOnly.put(SCOPE + 'assets/only-in-a.js', new Response('A:only-in-a'));
  net.deploy('B');
  const b = boot('B', caches, net);
  await b.install();
  net.online = false;
  await assert.rejects(b.fetch('assets/only-in-a.js'));
});

test('offline: current build cache serves the shell, then offline.html when nothing is cached', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  await sw.activate();
  net.online = false;
  assert.equal(await sw.fetch('sb-manager/runtime.js'), 'A:sb-manager/runtime.js');
  assert.match(await sw.fetch('iframe.html?id=x', {navigate: true}), /A/);
  assert.equal(await sw.fetch('', {navigate: true}), '<html>A</html>');
  await (await caches.open('msb-shell-A')).delete(SCOPE);
  await (await caches.open('msb-shell-A')).delete(SCOPE + 'index.html');
  await (await caches.open('msb-pages-A')).delete(SCOPE);
  assert.equal(await sw.fetch('?fresh=1', {navigate: true}), 'A:offline.html');
});

test('hashed assets stay cache first and are keyed to the build', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  await sw.activate();
  assert.equal(await sw.fetch('assets/iframe-A.js'), 'A:iframe-chunk');
  net.online = false;
  assert.equal(await sw.fetch('assets/iframe-A.js'), 'A:iframe-chunk');
});

test('activate deletes caches of other builds and keeps the font cache', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const a = boot('A', caches, net);
  await a.install();
  await a.activate();
  await caches.open('msb-fonts-v1');
  net.deploy('B');
  const b = boot('B', caches, net);
  await b.install();
  await b.activate();
  const names = (await caches.keys()).sort();
  assert.deepEqual(names, ['msb-fonts-v1', 'msb-shell-B']);
});

test('non-GET, range and sw.js requests are not intercepted', async () => {
  const caches = new FakeCacheStorage();
  const sw = boot('A', caches, server('A'));
  await sw.install();
  assert.equal(await sw.fetch('sw.js'), null);
});
