import test from 'node:test';
import assert from 'node:assert/strict';
import {valueFromY, fractionOf, keyToValue} from './sliderVertical.js';

test('the bottom of the track is the minimum and the top is the maximum', () => {
  assert.equal(valueFromY(200, 200, 0, 100), 0);
  assert.equal(valueFromY(0, 200, 0, 100), 100);
  assert.equal(valueFromY(100, 200, 0, 100), 50);
});

test('values clamp to the range for touches outside the track', () => {
  assert.equal(valueFromY(-50, 200, 0, 100), 100);
  assert.equal(valueFromY(400, 200, 0, 100), 0);
});

test('step snaps to the nearest step', () => {
  assert.equal(valueFromY(140, 200, 0, 100, 10), 30);
  assert.equal(valueFromY(131, 200, 0, 100, 10), 30);
  assert.equal(valueFromY(0, 200, 0, 100, 10), 100);
});

test('a non-zero minimum is respected', () => {
  assert.equal(valueFromY(200, 200, 20, 80), 20);
  assert.equal(valueFromY(0, 200, 20, 80), 80);
});

test('zero height does not divide by zero', () => {
  assert.equal(valueFromY(10, 0, 0, 100), 0);
});

test('fractionOf is 0..1 and safe on an empty range', () => {
  assert.equal(fractionOf(25, 0, 100), 0.25);
  assert.equal(fractionOf(5, 5, 5), 0);
  assert.equal(fractionOf(500, 0, 100), 1);
});

test('keys: up and right increase, down and left decrease, not mirrored', () => {
  assert.equal(keyToValue('ArrowUp', 50, 0, 100, 5), 55);
  assert.equal(keyToValue('ArrowRight', 50, 0, 100, 5), 55);
  assert.equal(keyToValue('ArrowDown', 50, 0, 100, 5), 45);
  assert.equal(keyToValue('ArrowLeft', 50, 0, 100, 5), 45);
  assert.equal(keyToValue('PageUp', 50, 0, 100, 5), 100);
  assert.equal(keyToValue('PageDown', 50, 0, 100, 5), 0);
  assert.equal(keyToValue('Home', 50, 0, 100, 5), 0);
  assert.equal(keyToValue('End', 50, 0, 100, 5), 100);
  assert.equal(keyToValue('ArrowUp', 100, 0, 100, 5), 100);
  assert.equal(keyToValue('a', 50, 0, 100, 5), null);
});

test('keys without a step move by one percent of the range', () => {
  assert.equal(keyToValue('ArrowUp', 50, 0, 200), 52);
});
