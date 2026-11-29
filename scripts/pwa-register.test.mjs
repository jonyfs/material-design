// Runs pwa-register.js against a minimal fake DOM and service worker API (no dependency).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const source = readFileSync(process.env.REGISTER_SOURCE ?? new URL('../.storybook/public/pwa-register.js', import.meta.url), 'utf8');

function el() {
  const listeners = {};
  const e = {
    children: [], attrs: {}, listeners,
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(t, fn) { (listeners[t] ??= []).push(fn); },
    querySelector() { return null; },
    remove() { this.removed = true; },
  };
  return e;
}

function run({registration, controller = {}, prodMeta = true}) {
  const created = [];
  const winListeners = {};
  const sw = {
    controller,
    addEventListener() {},
    register: async () => registration,
    getRegistrations: async () => [],
  };
  const ctx = {
    URL, URLSearchParams, Date, console, setTimeout: () => 0,
    location: {search: '', href: 'https://example.test/material-design/', reload() {}},
    navigator: {serviceWorker: sw, userAgent: 'Chrome', platform: 'Linux', maxTouchPoints: 0},
    localStorage: {getItem: () => null, setItem() {}, removeItem() {}},
    matchMedia: () => ({matches: false}),
    document: {
      currentScript: {src: 'https://example.test/material-design/pwa-register.js'},
      visibilityState: 'visible',
      head: el(), body: el(),
      querySelector: (sel) => (sel.includes('pwa-sw') && prodMeta ? {} : null),
      getElementById: () => null,
      createElement: () => { const e = el(); created.push(e); return e; },
      addEventListener() {},
    },
    addEventListener: (t, fn) => { (winListeners[t] ??= []).push(fn); },
    caches: undefined,
  };
  ctx.window = ctx;
  ctx.top = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  return {ctx, created, fire: (t) => (winListeners[t] ?? []).forEach((fn) => fn({}))};
}

const tick = () => new Promise((r) => setTimeout(r, 0));

test('N3: a worker that is already installing when the page registers still triggers the update prompt', async () => {
  const worker = {state: 'installing', listeners: {}, addEventListener(t, fn) { this.listeners[t] = fn; }, postMessage() {}};
  const registration = {installing: worker, waiting: null, addEventListener() {}};
  const {created, fire} = run({registration});
  fire('load');
  await tick();
  assert.ok(worker.listeners.statechange, 'statechange listener attached to the installing worker');
  worker.state = 'installed';
  worker.listeners.statechange();
  assert.ok(created.some((e) => e.id === 'pwa-update'), 'update card created');
});

test('first install (no controller) does not prompt', async () => {
  const worker = {state: 'installing', listeners: {}, addEventListener(t, fn) { this.listeners[t] = fn; }};
  const {created, fire} = run({registration: {installing: worker, waiting: null, addEventListener() {}}, controller: null});
  fire('load');
  await tick();
  worker.state = 'installed';
  worker.listeners.statechange();
  assert.ok(!created.some((e) => e.id === 'pwa-update'));
});

test('dev server (no production flag) does not register the worker', async () => {
  let registered = false;
  const registration = {installing: null, waiting: null, addEventListener() {}};
  const {ctx, fire} = run({registration, prodMeta: false});
  ctx.navigator.serviceWorker.register = async () => { registered = true; return registration; };
  fire('load');
  await tick();
  assert.equal(registered, false);
});
