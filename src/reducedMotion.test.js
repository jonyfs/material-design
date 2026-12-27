import test from 'node:test';
import assert from 'node:assert/strict';
import {readReduced, subscribeReduced, forceReduced} from './reducedMotion.ts';

/* A fake window whose preference can be flipped while "the page is open". */
function fakeHost(initial) {
  const listeners = new Set();
  const mq = {
    matches: initial,
    addEventListener: (_t, f) => listeners.add(f),
    removeEventListener: (_t, f) => listeners.delete(f),
  };
  return {host: {matchMedia: () => mq}, flip: (v) => { mq.matches = v; listeners.forEach((f) => f()); }, listeners};
}

test('reads the live preference, and sees it change after mount', () => {
  const {host, flip} = fakeHost(false);
  assert.equal(readReduced(host), false);
  flip(true);
  assert.equal(readReduced(host), true);
});
test('subscribers are told when the preference flips, and unsubscribe cleanly', () => {
  const {host, flip, listeners} = fakeHost(false);
  let seen = 0;
  const off = subscribeReduced(host, () => { seen++; });
  flip(true);
  assert.equal(seen, 1);
  off();
  assert.equal(listeners.size, 0);
});
test('the forced global wins in both directions', () => {
  const {host} = fakeHost(true);
  assert.equal(readReduced(host, false), false);
  assert.equal(readReduced(fakeHost(false).host, true), true);
});
test('no matchMedia (server, native) means motion is allowed and nothing to subscribe to', () => {
  assert.equal(readReduced(undefined), false);
  assert.equal(readReduced({}), false);
  assert.equal(subscribeReduced({}, () => {}), null);
});

/* The Storybook motion toolbar: 'full' must leave the global unset so the OS preference still applies. */
test('forceReduced: full motion leaves the global unset, reduced sets it, cleanup clears it', () => {
  const g = {};
  const clear = forceReduced(g, false);
  assert.equal('__mdReducedMotion' in g, false);
  assert.equal(readReduced({matchMedia: () => ({matches: true, addEventListener() {}, removeEventListener() {}})}, g.__mdReducedMotion), true);
  const clear2 = forceReduced(g, true);
  assert.equal(g.__mdReducedMotion, true);
  clear2();
  assert.equal('__mdReducedMotion' in g, false);
  clear();
  assert.equal('__mdReducedMotion' in g, false);
});

/* `moveTo` is what every Animated.Value mover uses: under reduced motion the value jumps and no animation is built. */
test('moveTo jumps the value and builds no animation when reduced', async () => {
  const {moveTo} = await import('./reducedMotion.ts');
  let value = 0;
  let built = 0;
  moveTo({setValue: (v) => { value = v; }}, 1, true, () => { built += 1; return {start() {}}; });
  assert.equal(value, 1);
  assert.equal(built, 0);
});

test('moveTo starts the animation when motion is allowed', async () => {
  const {moveTo} = await import('./reducedMotion.ts');
  let started = 0;
  let value = 0;
  moveTo({setValue: (v) => { value = v; }}, 1, false, () => ({start: () => { started += 1; }}));
  assert.equal(started, 1);
  assert.equal(value, 0);
});

/* Off the web there is no media query: the store caches AccessibilityInfo's asynchronous answer. */
function fakeInfo(answer) {
  const listeners = new Set();
  return {
    info: {
      isReduceMotionEnabled: () => answer,
      addEventListener: (_e, f) => { listeners.add(f); return {remove: () => listeners.delete(f)}; },
    },
    emit: (v) => listeners.forEach((f) => f(v)),
    listeners,
  };
}
const nativeStore = async (info, forced = () => undefined) => {
  const {createReducedStore} = await import('./reducedMotion.ts');
  return createReducedStore(() => ({}), forced, () => info);
};

test('native: false until AccessibilityInfo answers, then cached for later first renders', async () => {
  const {info, listeners} = fakeInfo(Promise.resolve(true));
  const store = await nativeStore(info);
  assert.equal(store.getSnapshot(), false);
  let told = 0;
  const off = store.subscribe(() => { told++; });
  await null;
  assert.equal(store.getSnapshot(), true);
  assert.equal(told, 1);
  off();
  assert.equal(listeners.size, 0);
  assert.equal(store.getSnapshot(), true);
});

test('native: a change event beats an answer that arrives after it', async () => {
  let answer;
  const {info, emit} = fakeInfo(new Promise((r) => { answer = r; }));
  const store = await nativeStore(info);
  store.subscribe(() => {});
  emit(true);
  answer(false);
  await null;
  assert.equal(store.getSnapshot(), true);
});

test('native: the forced global wins over the device, and a rejected query is swallowed', async () => {
  const {info} = fakeInfo(Promise.reject(new Error('no module')));
  let forced = true;
  const store = await nativeStore(info, () => forced);
  store.subscribe(() => {});
  await null;
  assert.equal(store.getSnapshot(), true);
  forced = undefined;
  assert.equal(store.getSnapshot(), false);
});
