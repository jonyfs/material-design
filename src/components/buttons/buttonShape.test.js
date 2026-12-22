import test from 'node:test';
import assert from 'node:assert/strict';
import {FULL, PRESSED, SQUARE, lineStarts, radiusAt, shapeStops} from './buttonShape.ts';
import {BUTTON_SIZES} from './buttonSizes.ts';
import {shape} from '../../theme/tokens.js';

const stops = (size, height = BUTTON_SIZES[size].height, corners = shape) => shapeStops(corners, BUTTON_SIZES[size], height);

/* #354 B6. Compose Material 3, Button{XSmall,Small,Medium,Large,XLarge}Tokens.kt: PressedContainerShape and ContainerShapeSquare. */
test('the pressed and square radii are the M3 ones at every size', () => {
  assert.deepEqual(Object.keys(BUTTON_SIZES).map((s) => [s, stops(s).pressed, stops(s).square]),
    [['xs', 8, 12], ['s', 8, 12], ['m', 12, 16], ['l', 16, 28], ['xl', 16, 28]]);
});

test('a full corner rests at shape.full and moves from the real half height', () => {
  assert.equal(radiusAt(FULL, stops('m')), 9999);
  assert.ok(Math.abs(radiusAt(FULL - 0.001, stops('m')) - 28) < 0.1);
  assert.ok(Math.abs(radiusAt(FULL - 0.001, stops('m', 80)) - 40) < 0.1, 'a wrapped label makes it 80dp tall');
});

test('the radius falls all the way to pressed, and an overshoot stays at the ends', () => {
  const s = stops('l');
  const run = [2, 1.75, 1.5, 1.25, 1, 0.75, 0.5, 0.25, 0].map((v) => radiusAt(v, s));
  for (let i = 1; i < run.length; i++) assert.ok(run[i] < run[i - 1], `${run}`);
  assert.equal(radiusAt(SQUARE, s), 28);
  assert.equal(radiusAt(PRESSED - 0.1, s), 16);
  assert.equal(radiusAt(FULL + 0.1, s), 9999);
});

test('no stop is rounder than the pill of a short button or of a square theme', () => {
  assert.deepEqual(stops('xs', 12), {pressed: 6, square: 6, half: 6, full: 9999});
  assert.deepEqual(stops('m', 56, {...shape, full: 4}), {pressed: 4, square: 4, half: 4, full: 4});
});

test('an item below the line before it starts a new line', () => {
  assert.deepEqual(lineStarts([0, 0, 0]), [0]);
  assert.deepEqual(lineStarts([0, 0.4, 64, 64, 128]), [0, 2, 4]);
  assert.deepEqual(lineStarts([undefined, 0, undefined, 64]), [0, 3]);
  assert.deepEqual(lineStarts([]), []);
});
