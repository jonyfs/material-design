import test from 'node:test';
import assert from 'node:assert/strict';
import {announce, moveFocus} from './screenReader.js';

const fakeInfo = () => {
  const calls = [];
  return {
    calls,
    announceForAccessibility: (t) => calls.push(['announce', t]),
    setAccessibilityFocus: (tag) => calls.push(['focus', tag]),
  };
};

test('announce: iOS speaks the text through AccessibilityInfo (it has no live regions)', () => {
  const info = fakeInfo();
  assert.equal(announce('ios', 'Page 3 of 20', info), true);
  assert.deepEqual(info.calls, [['announce', 'Page 3 of 20']]);
});

test('announce: web and Android leave it to the live region, so nothing is said twice', () => {
  for (const os of ['web', 'android']) {
    const info = fakeInfo();
    assert.equal(announce(os, 'Page 3 of 20', info), false);
    assert.deepEqual(info.calls, []);
  }
});

test('announce: empty text says nothing', () => {
  const info = fakeInfo();
  assert.equal(announce('ios', '', info), false);
  assert.deepEqual(info.calls, []);
});

test('moveFocus: web moves DOM focus and never calls the native API', () => {
  const info = fakeInfo();
  let focused = 0;
  moveFocus('web', {focus: () => { focused++; }}, {...info, findNodeHandle: () => 7});
  assert.equal(focused, 1);
  assert.deepEqual(info.calls, []);
});

test('moveFocus: native moves screen-reader focus to the node handle', () => {
  for (const os of ['ios', 'android']) {
    const info = fakeInfo();
    let focused = 0;
    const node = {focus: () => { focused++; }};
    moveFocus(os, node, {...info, findNodeHandle: (n) => (n === node ? 42 : null)});
    assert.deepEqual(info.calls, [['focus', 42]]);
    assert.equal(focused, 0);
  }
});

test('moveFocus: no node, or no handle, does nothing', () => {
  const info = fakeInfo();
  moveFocus('ios', null, {...info, findNodeHandle: () => 1});
  moveFocus('ios', {}, {...info, findNodeHandle: () => null});
  assert.deepEqual(info.calls, []);
});
