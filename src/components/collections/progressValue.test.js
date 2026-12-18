import test from 'node:test';
import assert from 'node:assert/strict';
import {progressValue, ariaValue} from './progressValue.ts';

test('determinate: a clamped 0-1 fraction, mirrored as aria-value* for the web', () => {
  assert.deepEqual(progressValue(0.6, false), {min: 0, max: 1, now: 0.6});
  assert.deepEqual(progressValue(1.4, false), {min: 0, max: 1, now: 1});
  assert.deepEqual(progressValue(-1, false), {min: 0, max: 1, now: 0});
  assert.deepEqual(progressValue(NaN, false), {min: 0, max: 1, now: 0});
  assert.deepEqual(ariaValue(progressValue(0.25, false)), {'aria-valuemin': 0, 'aria-valuemax': 1, 'aria-valuenow': 0.25});
});

test('indeterminate: no value at all, so nothing reads as a measurement', () => {
  assert.equal(progressValue(0.6, true), undefined);
  assert.deepEqual(ariaValue(undefined), {});
});
