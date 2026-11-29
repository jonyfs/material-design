const test = require('node:test');
const assert = require('node:assert');
const {keepWidth, columnsForWidth, itemLayout} = require('./grid-core');

test('keepWidth keeps the last positive width when a hidden section reports 0', () => {
  assert.strictEqual(keepWidth(0, 360), 360);
  assert.strictEqual(keepWidth(360, 0), 360);
  assert.strictEqual(keepWidth(360, 480), 480);
  assert.strictEqual(keepWidth(0, 0), 0);
});

test('keepWidth ignores values that are not positive finite numbers', () => {
  assert.strictEqual(keepWidth(360, -1), 360);
  assert.strictEqual(keepWidth(360, NaN), 360);
  assert.strictEqual(keepWidth(360, Infinity), 360);
  assert.strictEqual(keepWidth(360, undefined), 360);
});

test('columnsForWidth always gives at least one column, also before the first layout', () => {
  assert.strictEqual(columnsForWidth(0, 240, 12), 1);
  assert.strictEqual(columnsForWidth(360, 240, 12), 1);
  assert.strictEqual(columnsForWidth(492, 240, 12), 2);
  assert.strictEqual(columnsForWidth(1000, 240, 12), 4);
  assert.strictEqual(columnsForWidth(995, 240, 12), 3);
});

test('columnsForWidth floors fractional widths', () => {
  assert.strictEqual(columnsForWidth(503.9, 240, 12), 2);
  assert.strictEqual(columnsForWidth(491.5, 240, 12), 1);
  assert.strictEqual(columnsForWidth(1000, 240.5, 12.25), 3);
});

test('columnsForWidth returns 1 for non-finite or non-positive input', () => {
  assert.strictEqual(columnsForWidth(NaN, 240, 12), 1);
  assert.strictEqual(columnsForWidth(Infinity, 240, 12), 1);
  assert.strictEqual(columnsForWidth(-Infinity, 240, 12), 1);
  assert.strictEqual(columnsForWidth(-300, 240, 12), 1);
  assert.strictEqual(columnsForWidth(undefined, 240, 12), 1);
});

test('columnsForWidth guards a zero, negative or non-finite divisor', () => {
  assert.strictEqual(columnsForWidth(500, 0, 0), 1);
  assert.strictEqual(columnsForWidth(500, 10, -10), 1);
  assert.strictEqual(columnsForWidth(500, NaN, 12), 1);
  assert.strictEqual(columnsForWidth(500, 240, NaN), 1);
  assert.strictEqual(columnsForWidth(500, Infinity, 12), 1);
});

test('itemLayout is not ready (hidden, one column) until the first positive width', () => {
  assert.deepStrictEqual(itemLayout(0, 240, 12), {ready: false, columns: 1, itemWidth: null});
  assert.deepStrictEqual(itemLayout(NaN, 240, 12), {ready: false, columns: 1, itemWidth: null});
});

test('itemLayout splits the measured width across columns minus gaps', () => {
  assert.deepStrictEqual(itemLayout(360, 240, 12), {ready: true, columns: 1, itemWidth: 360});
  assert.deepStrictEqual(itemLayout(492, 240, 12), {ready: true, columns: 2, itemWidth: 240});
});
