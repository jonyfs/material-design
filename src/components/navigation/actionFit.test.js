import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleCount, layoutFor} from './actionFit.js';

test('everything fits: no overflow', () => {
  assert.equal(visibleCount(240, 5, 48), 5);
  assert.equal(visibleCount(500, 3, 48), 3);
});

test('too narrow: reserve one slot for the overflow button', () => {
  assert.equal(visibleCount(200, 5, 48), 3); // 4 slots, one is the overflow button
  assert.equal(visibleCount(144, 5, 48), 2);
});

test('the overflow button alone still fits when no action does', () => {
  assert.equal(visibleCount(48, 3, 48), 0);
  assert.equal(visibleCount(10, 3, 48), 0);
});

test('gaps count toward the width', () => {
  assert.equal(visibleCount(5 * 48 + 4 * 4, 5, 48, 4), 5);
  assert.equal(visibleCount(5 * 48 + 4 * 4 - 1, 5, 48, 4), 3);
});

test('layoutFor: unmeasured renders nothing, no overflow button', () => {
  assert.deepEqual(layoutFor(undefined, 4, 48), {measured: false, shown: 0, overflow: false});
  assert.deepEqual(layoutFor(0, 4, 48), {measured: false, shown: 0, overflow: false});
});

test('layoutFor: narrower than one slot shows nothing at all, not an overflow button that cannot fit', () => {
  assert.deepEqual(layoutFor(30, 3, 48), {measured: true, shown: 0, overflow: false});
  assert.deepEqual(layoutFor(47, 3, 48), {measured: true, shown: 0, overflow: false});
});

test('layoutFor: exactly one slot shows only the overflow button', () => {
  assert.deepEqual(layoutFor(48, 3, 48), {measured: true, shown: 0, overflow: true});
});

test('layoutFor: everything fits, or some overflow', () => {
  assert.deepEqual(layoutFor(240, 5, 48), {measured: true, shown: 5, overflow: false});
  assert.deepEqual(layoutFor(200, 5, 48), {measured: true, shown: 3, overflow: true});
  assert.deepEqual(layoutFor(100, 0, 48), {measured: true, shown: 0, overflow: false});
});

test('layoutFor sweep: never exceeds the width and never hides an action without an overflow button', () => {
  for (let w = 1; w <= 400; w += 7) {
    const l = layoutFor(w, 6, 48, 4);
    const slots = l.shown + (l.overflow ? 1 : 0);
    assert.ok(slots * 48 + Math.max(0, slots - 1) * 4 <= w || slots === 0, `overflows at ${w}`);
    if (l.measured && l.shown < 6 && w >= 48) assert.ok(l.overflow, `silent loss at ${w}`);
  }
});

test('zero items and unmeasured width', () => {
  assert.equal(visibleCount(100, 0, 48), 0);
  assert.equal(visibleCount(0, 4, 48), 0);
  assert.equal(visibleCount(undefined, 4, 48), 0);
});
