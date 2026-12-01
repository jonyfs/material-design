// Series dash patterns and the dash attribute the charts derive from them (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {seriesDash, dashAttr, quantile, SERIES_DASH} from './chartUtils.js';

test('dashAttr spreads nothing for a solid series and a strokeDasharray for a dashed one', () => {
  assert.deepEqual(dashAttr(0), {});
  assert.equal('strokeDasharray' in dashAttr(0), false);
  assert.deepEqual(dashAttr(1), {strokeDasharray: '6,4'});
  assert.deepEqual(dashAttr(SERIES_DASH.length + 3), {strokeDasharray: '10,4,2,4'});
});

test('the first series is solid: no dash attribute', () => {
  assert.equal(seriesDash(0), null);
  assert.equal(seriesDash(0)?.join(','), undefined);
});

test('later series get a comma-joined dash array', () => {
  assert.equal(seriesDash(1)?.join(','), '6,4');
  assert.equal(seriesDash(3)?.join(','), '10,4,2,4');
});

test('dash patterns wrap around after the last one', () => {
  assert.equal(seriesDash(SERIES_DASH.length), null);
  assert.equal(seriesDash(SERIES_DASH.length + 1)?.join(','), '6,4');
});

test('quantile interpolates between neighbours and returns the last value at q = 1', () => {
  const s = [1, 2, 3, 4];
  assert.equal(quantile(s, 0), 1);
  assert.equal(quantile(s, 0.5), 2.5);
  assert.equal(quantile(s, 0.25), 1.75);
  assert.equal(quantile(s, 1), 4);
  assert.equal(quantile([7], 0.75), 7);
});

test('quantile of an empty array is NaN', () => {
  assert.ok(Number.isNaN(quantile([], 0.5)));
});
