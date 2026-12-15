// Series dash patterns and the dash attribute the charts derive from them (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {seriesDash, dashAttr, quantile, SERIES_DASH, localIsoDate} from './chartUtils.js';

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

// The inline version BoxPlotChart used before `quantile` was lifted into chartUtils.
const inlineQuantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
};

test('quantile differs from the old inline version only for empty input (undefined became NaN)', () => {
  assert.equal(inlineQuantile([], 0.5), undefined);
  assert.ok(Number.isNaN(quantile([], 0.5)));
  for (const s of [[5], [1, 2], [1, 2, 3, 4, 9], [-3, 0, 0, 8]]) {
    for (const q of [0, 0.25, 0.5, 0.75, 1]) assert.equal(quantile(s, q), inlineQuantile(s, q));
  }
});

/* A calendar key is the local calendar day. toISOString() converts to UTC, so local midnight in a
   UTC+ zone became the previous day (run with TZ=Asia/Tokyo to see it). */
test('localIsoDate keeps the local calendar day at local midnight', () => {
  assert.equal(localIsoDate(new Date(2026, 0, 15, 0, 0)), '2026-01-15');
  assert.equal(localIsoDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
