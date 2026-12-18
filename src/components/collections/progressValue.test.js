import test from 'node:test';
import assert from 'node:assert/strict';
import {progressValue, ariaValue} from './progressValue.ts';

/* A whole-number percent, like LinearWavyProgress: React Native Android reads `accessibilityValue` with
   `asInt()` (ReactAccessibilityDelegate), so a 0-1 fraction would always be announced as 0 percent. */
test('determinate: a clamped whole percent, mirrored as aria-value* for the web', () => {
  assert.deepEqual(progressValue(0.6, false), {min: 0, max: 100, now: 60});
  assert.deepEqual(progressValue(1.4, false), {min: 0, max: 100, now: 100});
  assert.deepEqual(progressValue(-1, false), {min: 0, max: 100, now: 0});
  assert.deepEqual(progressValue(NaN, false), {min: 0, max: 100, now: 0});
  assert.deepEqual(progressValue(0.333, false), {min: 0, max: 100, now: 33});
  assert.ok(Number.isInteger(progressValue(0.0071, false).now));
  assert.deepEqual(ariaValue(progressValue(0.25, false)), {'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 25});
});

test('indeterminate: no value at all, so nothing reads as a measurement', () => {
  assert.equal(progressValue(0.6, true), undefined);
  assert.deepEqual(ariaValue(undefined), {});
});
