import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbBounds, trackHitSlop} from './rangeSliderBounds.ts';

test('thumbBounds: each thumb stops at the other plus minGap, clamped to the track', () => {
  assert.deepEqual(thumbBounds(0, [20, 80], 0, 100, 10), {min: 0, max: 70});
  assert.deepEqual(thumbBounds(1, [20, 80], 0, 100, 10), {min: 30, max: 100});
});

test('thumbBounds: never leaves [min, max] when the gap exceeds the room', () => {
  assert.deepEqual(thumbBounds(1, [95, 100], 0, 100, 20), {min: 100, max: 100});
  assert.deepEqual(thumbBounds(0, [0, 5], 0, 100, 20), {min: 0, max: 0});
});

test('trackHitSlop: the 44dp track reaches 48dp from above, since only the space above it is inside the root', () => {
  assert.deepEqual(trackHitSlop(10, {top: 2, bottom: 2, left: 0, right: 0}), {left: 10, right: 10, top: 4, bottom: 0});
});

test('trackHitSlop: with no slop to add it keeps the reach past the ends', () => {
  assert.deepEqual(trackHitSlop(10, undefined), {left: 10, right: 10, top: 0, bottom: 0});
});
