import test from 'node:test';
import assert from 'node:assert/strict';
import {swipeOffset, swipeSettle} from './swipeCore.ts';

test('LTR: dragging left reveals, offset clamps to [-reveal, 0]', () => {
  assert.equal(swipeOffset(-30, false, 72, false), -30);
  assert.equal(swipeOffset(-200, false, 72, false), -72);
  assert.equal(swipeOffset(40, false, 72, false), 0);
  assert.equal(swipeOffset(20, true, 72, false), -52);
});
test('RTL: dragging right reveals, offset clamps to [0, reveal]', () => {
  assert.equal(swipeOffset(30, false, 72, true), 30);
  assert.equal(swipeOffset(200, false, 72, true), 72);
  assert.equal(swipeOffset(-40, false, 72, true), 0);
  assert.equal(swipeOffset(-20, true, 72, true), 52);
});
test('settle: opens past half the reveal, in the direction of the mode', () => {
  assert.equal(swipeSettle(-50, false, 72, false), -72);
  assert.equal(swipeSettle(-20, false, 72, false), 0);
  assert.equal(swipeSettle(50, false, 72, true), 72);
  assert.equal(swipeSettle(20, false, 72, true), 0);
  assert.equal(swipeSettle(10, true, 72, false), -72);
  assert.equal(swipeSettle(-10, true, 72, true), 72);
});
test('settle never returns -0', () => {
  assert.ok(Object.is(swipeSettle(0, false, 72, false), 0));
  assert.ok(Object.is(swipeSettle(0, false, 72, true), 0));
});

/* #232: a swipe taken away mid-gesture (a parent ScrollView, the system) left the row at a partial offset. */
import {swipeResponder} from './swipeCore.ts';

const harness = (open = false, rtl = false) => {
  const seen = {value: [], snap: []};
  const cfg = swipeResponder({open, reveal: 72, rtl, setValue: (v) => seen.value.push(v), snap: (v) => seen.snap.push(v)});
  return {cfg, seen};
};

test('responder: claims only a horizontal drag past 8px', () => {
  const {cfg} = harness();
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -12, dy: 2}), true);
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -6, dy: 0}), false);
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -12, dy: 20}), false);
});

test('responder: move follows the finger, release settles', () => {
  const {cfg, seen} = harness();
  cfg.onPanResponderMove(null, {dx: -30});
  cfg.onPanResponderRelease(null, {dx: -50});
  assert.deepEqual(seen.value, [-30]);
  assert.deepEqual(seen.snap, [-72]);
});

test('responder: keeps a horizontal swipe it has claimed instead of handing it to a scroll view', () => {
  const {cfg} = harness();
  assert.equal(cfg.onPanResponderTerminationRequest(null, {dx: -30}), false);
});

test('responder: a terminated swipe still settles, open or closed, never at a partial offset', () => {
  const a = harness();
  a.cfg.onPanResponderTerminate(null, {dx: -50});
  assert.deepEqual(a.seen.snap, [-72]);
  const b = harness();
  b.cfg.onPanResponderTerminate(null, {dx: -20});
  assert.deepEqual(b.seen.snap, [0]);
  const c = harness(true, true);
  c.cfg.onPanResponderTerminate(null, {dx: -10});
  assert.deepEqual(c.seen.snap, [72]);
});
