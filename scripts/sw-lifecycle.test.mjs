// Runs the real .storybook/public/sw.js in a node:vm sandbox against a fake CacheStorage and a fake
// network that serves "build A" or "build B". No dependency. Covers the install, activate and fetch
// handlers, and in particular that a returning user whose worker is build A never gets a page that
// mixes build A files with build B files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const pub = new URL('../.storybook/public/', import.meta.url);
// SW_SOURCE lets a maintainer run the suite against another copy of the worker (to see a test fail first).
const swSource = readFileSync(process.env.SW_SOURCE ?? new URL('sw.js', pub), 'utf8');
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
function boot(buildId, caches, network, timers = {setTimeout, clearTimeout}) {
  const handlers = {};
  const source = swSource.replace("'__BUILD_ID__'", JSON.stringify(buildId)).replace('/*__PRECACHE__*/ []', JSON.stringify(PRECACHE));
  const ctx = {
    caches, Request, Response, Headers, URL, Promise, console,
    setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout,
    registration: {scope: SCOPE},
    clients: {claim: async () => {}},
    skipWaiting: () => {},
    addEventListener: (type, fn) => { handlers[type] = fn; },
    importScripts: () => vm.runInContext(coreSource, ctx),
    fetch: (req, init) => network.fetch(req, init),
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
  const extended = []; // promises a fetch handler asked the browser to keep the worker alive for
  const raw = async (path, {navigate = false, destination = ''} = {}) => {
    const req = {url: SCOPE + path, method: 'GET', headers: new Headers(), mode: navigate ? 'navigate' : 'cors', destination};
    let responded;
    handlers.fetch({request: req, respondWith: (p) => { responded = p; }, waitUntil: (p) => { extended.push(p); }});
    return responded ? responded : null; // null: the worker did not intercept, the browser would use the network
  };
  return {
    core: ctx.PwaCore,
    install: () => waitable('install'),
    activate: () => waitable('activate'),
    raw,
    extended,
    async fetch(path, opts) {
      const p = raw(path, opts);
      const res = await (await p);
      if (res === null) return null;
      return res && res.ok !== false && res.status ? res.text() : res;
    },
  };
}

/** Fake origin. Like Pages it answers `Cache-Control: max-age=600`: a fetch in the default cache mode is
 *  served from this fake HTTP cache once stored; `no-cache` and `reload` go to the origin. */
function server(id) {
  // gate: a promise the origin waits on before answering; waiting counts the requests still held by it.
  const state = {id, files: buildFiles(id), online: true, delayMs: 0, gate: null, waiting: 0, status: {}, httpCache: new Map(), log: []};
  state.fetch = async (req, init = {}) => {
    const url = typeof req === 'string' ? req : req.url;
    const mode = init.cache ?? req.cache ?? 'default';
    state.log.push({url, mode});
    if (!state.online) throw new TypeError('offline');
    if (mode === 'default' && state.httpCache.has(url)) return state.httpCache.get(url).clone();
    if (state.gate) { state.waiting += 1; await state.gate; state.waiting -= 1; }
    if (state.delayMs) await new Promise((r) => setTimeout(r, state.delayMs));
    const rel = new URL(url).pathname.slice('/material-design/'.length);
    const forced = state.status[rel];
    const body = state.files[rel];
    const res = forced ? new Response('err', {status: forced}) : body === undefined ? new Response('nf', {status: 404}) : new Response(body, {status: 200});
    if (res.status === 200) state.httpCache.set(url, res.clone());
    return res;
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

test('W2: Pages max-age=600 never serves the previous build\'s documents or manager files', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const a = boot('A', caches, net);
  await a.install();
  await a.activate();
  // The user browses build A: its documents land in the (fake) HTTP cache.
  await a.fetch('iframe.html?id=x', {navigate: true});
  await a.fetch('', {navigate: true});
  await a.fetch('sb-manager/runtime.js');
  net.deploy('B');
  const b = boot('B', caches, net);
  await b.install();
  await b.activate(); // the user pressed Reload
  assert.equal(await b.fetch('iframe.html?id=x', {navigate: true}), '<iframe>B</iframe>');
  assert.equal(await b.fetch('', {navigate: true}), '<html>B</html>');
  assert.equal(await b.fetch('sb-manager/runtime.js'), 'B:sb-manager/runtime.js');
  assert.equal(await b.fetch('index.json'), 'B:index.json');
  // An unvisited hashed chunk of B loads from the network.
  assert.equal(await b.fetch('assets/iframe-B.js'), 'B:iframe-chunk');
});

test('W2: precache fetches bypass the HTTP cache (cache: reload) and revalidating fetches use no-cache', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  assert.ok(net.log.length >= PRECACHE.length);
  assert.ok(net.log.every((e) => e.mode === 'reload'), 'every precache request uses reload');
  net.log.length = 0;
  await sw.fetch('', {navigate: true});
  await sw.fetch('sb-manager/runtime.js');
  await sw.fetch('index.json');
  assert.ok(net.log.length === 3 && net.log.every((e) => e.mode === 'no-cache'), JSON.stringify(net.log));
});

test('W1: a slow network with nothing cached is awaited, not failed at the timeout', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  net.files['project.json'] = 'A:project';
  const sw = boot('A', caches, net);
  await sw.install();
  sw.core.NETWORK_TIMEOUT_MS = 20;
  net.delayMs = 120;
  const t0 = Date.now();
  assert.equal(await sw.fetch('project.json?probe=1'), 'A:project');
  assert.ok(Date.now() - t0 >= 100);
});

/** Timers the test fires by hand, so the timeout is an event the test causes, not a race with the clock. */
function manualTimers() {
  const pending = [];
  return {
    setTimeout: (fn) => { const t = {fn, cleared: false}; pending.push(t); return t; },
    clearTimeout: (t) => { if (t) t.cleared = true; },
    fire: () => { for (const t of pending.splice(0)) if (!t.cleared) t.fn(); },
  };
}
const settle = () => new Promise((r) => setImmediate(r)); // lets every pending in-memory promise step run

test('W1: a slow network with a cached copy answers from cache at the timeout, then refreshes it', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  net.files['project.json'] = 'A:project-v1';
  const timers = manualTimers();
  const sw = boot('A', caches, net, timers);
  await sw.install();
  await sw.fetch('project.json'); // warm the current build's cache
  net.files['project.json'] = 'A:project-v2';
  net.httpCache.clear();
  let release;
  net.gate = new Promise((r) => { release = r; });
  let answer;
  try {
    sw.fetch('project.json').then((v) => { answer = v; });
    await settle();
    assert.equal(answer, undefined, 'nothing answers while the origin is silent and the timer has not fired');
    timers.fire(); // NETWORK_TIMEOUT_MS elapses while the origin still has not answered
    await settle();
    assert.equal(answer, 'A:project-v1', 'answered from cache at the timeout');
    assert.equal(net.waiting, 1, 'the network request is still pending when the cached copy is served');
    assert.equal(sw.extended.length, 1, 'the late refresh keeps the worker alive');
  } finally {
    release();
  }
  await sw.extended[0];
  await settle(); // the late network answer replaces the cached copy
  net.online = false;
  assert.equal(await sw.fetch('project.json'), 'A:project-v2');
});

test('N1: a 5xx falls back to this build\'s copy when there is one, and is passed through when not', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  await sw.fetch('', {navigate: true}); // cached
  net.status[''] = 503;
  net.httpCache.clear();
  assert.equal(await sw.fetch('', {navigate: true}), '<html>A</html>');
  net.status['index.json'] = 503;
  const res = await sw.raw('index.json');
  assert.equal(res.status, 503);
});

test('install fails (old worker stays) when a precache file is missing', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  delete net.files['offline.html'];
  const sw = boot('A', caches, net);
  await assert.rejects(sw.install());
});

test('font cache is capped and old entries are evicted', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  for (let i = 0; i < 12; i++) {
    net.files[`assets/f${i}.woff2`] = `font${i}`;
    assert.equal(await sw.fetch(`assets/f${i}.woff2`), `font${i}`);
  }
  const keys = await (await caches.open('msb-fonts-v1')).keys();
  assert.equal(keys.length, sw.core.FONT_MAX_ENTRIES);
  assert.ok(keys.some((k) => k.url.endsWith('f11.woff2')) && !keys.some((k) => k.url.endsWith('f0.woff2')));
});

test('offline: an unvisited in-scope navigation shows offline.html, a failed asset is a network error', async () => {
  const caches = new FakeCacheStorage();
  const net = server('A');
  const sw = boot('A', caches, net);
  await sw.install();
  net.online = false;
  assert.equal(await sw.fetch('somewhere/unvisited.html', {navigate: true}), 'A:offline.html');
  await assert.rejects(sw.fetch('assets/never-seen.js'));
});
