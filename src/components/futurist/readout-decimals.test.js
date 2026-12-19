// DataReadout tween precision (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {decimals, MAX_DECIMALS, tweenFrame} from './readout-decimals.js';

test('plain values keep their written places', () => {
  assert.equal(decimals(72), 0);
  assert.equal(decimals(72.4), 1);
  assert.equal(decimals(0.25), 2);
});

test('a float artefact is capped instead of showing 17 places', () => {
  assert.equal(decimals(0.1 + 0.2), MAX_DECIMALS);
  assert.equal(MAX_DECIMALS, 4);
});

test('exponent form counts the places the value really has, capped', () => {
  assert.equal(decimals(1.5e-7), MAX_DECIMALS);
  assert.equal(decimals(2e-3 * 1e-5), MAX_DECIMALS);
  assert.equal(decimals(1e21), 0);
  assert.equal(decimals(1.25e21), 0);
});

test('non-finite values have no places', () => {
  assert.equal(decimals(NaN), 0);
  assert.equal(decimals(Infinity), 0);
});

test('the last tween frame lands on the exact value, not one rounded to MAX_DECIMALS', () => {
  assert.equal(tweenFrame(0, 1 / 3, 1), 1 / 3);
  assert.equal(tweenFrame(10, 12.123456, 1), 12.123456);
});

test('mid-tween frames keep the precision of the end points', () => {
  assert.equal(tweenFrame(70, 80, 0.5), 79);
  assert.equal(tweenFrame(0, 1 / 3, 0.5), 0.2917);
});
