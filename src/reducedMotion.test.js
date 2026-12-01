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
