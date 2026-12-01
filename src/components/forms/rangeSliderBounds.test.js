import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbBounds} from './rangeSliderBounds.ts';

test('thumbBounds: each thumb stops at the other plus minGap, clamped to the track', () => {
  assert.deepEqual(thumbBounds(0, [20, 80], 0, 100, 10), {min: 0, max: 70});
  assert.deepEqual(thumbBounds(1, [20, 80], 0, 100, 10), {min: 30, max: 100});
});

test('thumbBounds: never leaves [min, max] when the gap exceeds the room', () => {
  assert.deepEqual(thumbBounds(1, [95, 100], 0, 100, 20), {min: 100, max: 100});
  assert.deepEqual(thumbBounds(0, [0, 5], 0, 100, 20), {min: 0, max: 0});
});
