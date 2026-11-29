import test from 'node:test';
import assert from 'node:assert/strict';
import {collapseFraction, barHeight, expandedTitleOpacity, collapsedTitleOpacity, FLEXIBLE_HEIGHTS} from './appBarCollapse.js';

test('collapseFraction clamps to 0..1 and ignores overscroll', () => {
  assert.equal(collapseFraction(-40, 88), 0);
  assert.equal(collapseFraction(0, 88), 0);
  assert.equal(collapseFraction(44, 88), 0.5);
  assert.equal(collapseFraction(88, 88), 1);
  assert.equal(collapseFraction(500, 88), 1);
});

test('collapseFraction is safe for a zero or invalid range', () => {
  assert.equal(collapseFraction(10, 0), 1);
  assert.equal(collapseFraction(0, 0), 0);
  assert.equal(collapseFraction(NaN, 88), 0);
  assert.equal(collapseFraction(undefined, 88), 0);
});

test('barHeight runs from the expanded to the collapsed height', () => {
  assert.equal(barHeight('large', 0), 152);
  assert.equal(barHeight('large', 1), 64);
  assert.equal(barHeight('medium', 0), 112);
  assert.equal(barHeight('medium', 1), 64);
  assert.equal(barHeight('large', 0.5), 108);
});

test('at most one title is visible at a time', () => {
  for (const f of [0, 0.2, 0.49, 0.5, 0.51, 0.9, 1]) {
    assert.ok(expandedTitleOpacity(f) === 0 || collapsedTitleOpacity(f) === 0, `both titles visible at ${f}`);
  }
  assert.equal(expandedTitleOpacity(0), 1);
  assert.equal(collapsedTitleOpacity(1), 1);
  assert.equal(collapsedTitleOpacity(0), 0);
  assert.equal(expandedTitleOpacity(1), 0);
});

test('heights table', () => {
  assert.deepEqual(FLEXIBLE_HEIGHTS.medium, {expanded: 112, collapsed: 64});
  assert.deepEqual(FLEXIBLE_HEIGHTS.large, {expanded: 152, collapsed: 64});
});
