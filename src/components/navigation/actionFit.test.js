import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleCount} from './actionFit.js';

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

test('zero items and unmeasured width', () => {
  assert.equal(visibleCount(100, 0, 48), 0);
  assert.equal(visibleCount(0, 4, 48), 0);
  assert.equal(visibleCount(undefined, 4, 48), 0);
});
