const test = require('node:test');
const assert = require('node:assert');
const {keepWidth, gridColumns} = require('./grid-core');

test('keepWidth keeps the last positive width when a hidden section reports 0', () => {
  assert.strictEqual(keepWidth(0, 360), 360);
  assert.strictEqual(keepWidth(360, 0), 360);
  assert.strictEqual(keepWidth(360, 480), 480);
  assert.strictEqual(keepWidth(0, 0), 0);
});

test('keepWidth ignores values that are not positive finite numbers', () => {
  assert.strictEqual(keepWidth(360, -1), 360);
  assert.strictEqual(keepWidth(360, NaN), 360);
  assert.strictEqual(keepWidth(360, undefined), 360);
});

test('gridColumns always gives at least one column, also before the first layout', () => {
  assert.strictEqual(gridColumns(0, 240, 12), 1);
  assert.strictEqual(gridColumns(360, 240, 12), 1);
  assert.strictEqual(gridColumns(492, 240, 12), 2);
  assert.strictEqual(gridColumns(1000, 240, 12), 4);
  assert.strictEqual(gridColumns(995, 240, 12), 3);
});
