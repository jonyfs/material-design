// Series dash patterns and the dash attribute the charts derive from them (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {seriesDash, dashAttr, quantile, SERIES_DASH, localIsoDate, edgeInsets, alignedDomain} from './chartUtils.js';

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

/* Missing values (#231). null, undefined and NaN are gaps: no "NaN" in a path, no silent dip to zero. */
import {linePath, smoothPath, gapAreaPath, extent, summarise, paddedDomain} from './chartUtils.js';

const MISSING = [null, undefined, NaN];

test('linePath breaks at a missing point instead of printing NaN', () => {
  const d = linePath([[0, 10], [1, 20], null, [3, 30], [4, 40]]);
  assert.equal(d.includes('NaN'), false);
  assert.equal(d, 'M0.00 10.00 L1.00 20.00 M3.00 30.00 L4.00 40.00');
});

test('linePath skips points whose coordinates are not finite', () => {
  for (const v of MISSING) {
    const d = linePath([[0, 10], [1, v], [2, 30]]);
    assert.equal(/NaN|Infinity/.test(d), false, String(v));
    assert.equal(d, 'M0.00 10.00 M2.00 30.00');
  }
});

test('smoothPath smooths each run between gaps on its own', () => {
  const d = smoothPath([[0, 0], [1, 5], [2, 0], null, [4, 0], [5, 5], [6, 0]]);
  assert.equal(/NaN/.test(d), false);
  assert.equal((d.match(/M/g) || []).length, 2);
});

test('smoothPath never overshoots the two points a segment joins', () => {
  // A plateau after a rise: plain Catmull-Rom bulges above 10, inventing a peak the data does not have.
  const d = smoothPath([[0, 0], [1, 10], [2, 10], [3, 0]]);
  const ys = [...d.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map(m => Number(m[2]));
  assert.ok(Math.max(...ys) <= 10, `max y ${Math.max(...ys)}`);
  assert.ok(Math.min(...ys) >= 0, `min y ${Math.min(...ys)}`);
});

test('gapAreaPath closes each run to the baseline separately', () => {
  const d = gapAreaPath([[0, 10], [1, 20], null, [3, 30], [4, 40]], 100);
  assert.equal(d.includes('NaN'), false);
  assert.equal((d.match(/Z/g) || []).length, 2);
});

test('extent ignores missing values; null is not read as zero', () => {
  assert.deepEqual(extent([{data: [10, null, 20]}], {baseline: false}), [10, 20]);
  assert.deepEqual(extent([{data: [10, undefined, NaN, 20]}], {baseline: false}), [10, 20]);
});

test('summarise reports the finite values only', () => {
  const s = summarise([{label: 'Sales', data: [null, 10, NaN, 30, undefined]}]);
  assert.equal(s, 'Sales: up from 10 to 30, low 10, high 30.');
  assert.equal(summarise([{label: 'Sales', data: [null, NaN]}]), 'Sales: no data.');
});

test('paddedDomain fits the data without forcing zero in', () => {
  const [lo, hi] = paddedDomain([1000, 1004, 1010]);
  assert.ok(lo > 990 && lo <= 1000, `lo ${lo}`);
  assert.ok(hi >= 1010 && hi < 1020, `hi ${hi}`);
});

test('paddedDomain keeps zero when asked to', () => {
  assert.deepEqual(paddedDomain([3, 7], {zero: true, pad: 0}), [0, 7]);
});

test('paddedDomain never returns an empty or non-finite range', () => {
  for (const vals of [[], [5], [5, 5, 5], [0], [null, NaN], [-3]]) {
    const [lo, hi] = paddedDomain(vals);
    assert.ok(Number.isFinite(lo) && Number.isFinite(hi) && hi > lo, `${JSON.stringify(vals)} -> ${lo}, ${hi}`);
  }
  const [lo, hi] = paddedDomain([5]);
  assert.ok(lo < 5 && hi > 5);
});

test('edgeInsets: each edge is inset only by the marks near it', () => {
  // One huge bubble in the middle and small ones at the ends: the middle one fits without any inset.
  const marks = [{t: 0.05, r: 5}, {t: 0.5, r: 30}, {t: 0.95, r: 5}];
  const [lo, hi] = edgeInsets(marks, 300);
  assert.ok(lo < 6 && hi < 6, `insets ${lo}, ${hi} should come from the small end bubbles, not the 30px one`);
  // Every mark fits whole between the insets.
  const span = 300 - lo - hi;
  for (const {t, r} of marks) assert.ok(lo + t * span - r >= -1e-6 && lo + t * span + r <= 300 + 1e-6, `t ${t} r ${r}`);
});

test('edgeInsets: a big bubble at one edge insets that edge only', () => {
  const marks = [{t: 0, r: 20}, {t: 1, r: 4}];
  const [lo, hi] = edgeInsets(marks, 200);
  assert.ok(Math.abs(lo - 20) < 1e-6 && Math.abs(hi - 4) < 1e-6, `insets ${lo}, ${hi}`);
});

test('edgeInsets: no marks, no inset; marks bigger than the length never leave a negative span', () => {
  assert.deepEqual(edgeInsets([], 100), [0, 0]);
  const [lo, hi] = edgeInsets([{t: 0.5, r: 80}], 100);
  assert.ok(lo >= 0 && hi >= 0 && lo + hi <= 100, `insets ${lo}, ${hi}`);
});

test('alignedDomain puts a nice value on every gridline of the other axis', () => {
  // gridlines at 0, 25, 50 of a 0..61 axis
  const {lo, hi, ticks} = alignedDomain(0, 9, [0, 25, 50], 61);
  assert.equal(ticks.length, 3);
  assert.ok(lo <= 0 && hi >= 9);
  ticks.forEach((t, i) => assert.ok(Math.abs((t - lo) / (hi - lo) - [0, 25, 50][i] / 61) < 1e-9));
  assert.deepStrictEqual(ticks, [0, 5, 10]);
});

test('alignedDomain covers negative values', () => {
  const {lo, hi, ticks} = alignedDomain(-7, 13, [0, 50, 100], 100);
  assert.ok(lo <= -7 && hi >= 13);
  assert.deepStrictEqual(ticks, [-20, 0, 20]);
});

test('alignedDomain returns for input it cannot scale instead of searching for ever', () => {
  for (const [lo, hi, ticks, gridHi] of [[0, NaN, [0, 1], 1], [0, Infinity, [0, 1], 1], [NaN, 1, [0, 1], 1], [0, 1, [0, NaN], NaN], [0, 1, [0], 0]]) {
    const out = alignedDomain(lo, hi, ticks, gridHi);
    assert.deepStrictEqual(out, {lo: 0, hi: 1, ticks: []});
  }
});
