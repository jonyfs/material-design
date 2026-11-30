const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

test('rateAt: time-of-use bands and flat plan', () => {
  assert.equal(L.rateAt('tou', 3), 0.12);
  assert.equal(L.rateAt('tou', 12), 0.22);
  assert.equal(L.rateAt('tou', 18), 0.34);
  assert.equal(L.rateAt('flat', 18), 0.2);
});

test('hourlyKwh is deterministic, 24 long, non-negative', () => {
  const a = L.hourlyKwh(L.DEVICES, 0);
  assert.equal(a.length, 24);
  assert.deepEqual(a, L.hourlyKwh(L.DEVICES, 0));
  assert.ok(a.every((v) => v >= 0));
});

test('switching every device off removes usage', () => {
  const on = L.sum(L.hourlyKwh(L.DEVICES, 0));
  const off = L.sum(L.hourlyKwh(L.DEVICES.map((d) => ({...d, on: false})), 0));
  assert.equal(off, 0);
  assert.ok(on > 0);
});

test('costOf multiplies by the plan rate per hour', () => {
  const kwh = Array(24).fill(1);
  assert.equal(L.costOf(kwh, 'flat'), 4.8);
  assert.ok(L.costOf(kwh, 'tou') > 0);
});

test('windowKwh sums an inclusive hour window and clamps', () => {
  const kwh = Array.from({length: 24}, (_, i) => i);
  assert.equal(L.windowKwh(kwh, [2, 4]), 9);
  assert.equal(L.windowKwh(kwh, [-5, 30]), 276);
});

test('byCategory drops hidden categories', () => {
  assert.ok(L.byCategory(L.DEVICES, 0, []).some((c) => c.label === 'Heating'));
  assert.ok(!L.byCategory(L.DEVICES, 0, ['Heating']).some((c) => c.label === 'Heating'));
});

test('rangeSeries lengths: day 24, week 7, month 30', () => {
  assert.equal(L.rangeSeries(L.DEVICES, 'day').length, 24);
  assert.equal(L.rangeSeries(L.DEVICES, 'week').length, 7);
  assert.equal(L.rangeSeries(L.DEVICES, 'month').length, 30);
});

test('budgetState: ok, warn at 80%, over at 100%, none without budget', () => {
  assert.equal(L.budgetState(10, 100), 'ok');
  assert.equal(L.budgetState(85, 100), 'warn');
  assert.equal(L.budgetState(100, 100), 'over');
  assert.equal(L.budgetState(5, 0), 'none');
});

test('parseBudget accepts positive numbers only', () => {
  assert.equal(L.parseBudget('120'), 120);
  assert.equal(L.parseBudget('0'), null);
  assert.equal(L.parseBudget('abc'), null);
  assert.equal(L.parseBudget(''), null);
});

test('daysLeft counts from the fixed today (2026-06-15)', () => {
  assert.equal(L.daysLeft('2026-06-30'), 15);
  assert.equal(L.daysLeft('2026-06-10'), 0);
});

test('untilNow keeps the hours that have finished by the demo clock (09:00 counts hours 0 to 8)', () => {
  const kwh = Array.from({length: 24}, (_, i) => i);
  assert.equal(L.untilNow(kwh).length, L.NOW_HOUR);
  assert.equal(L.untilNow(kwh)[L.NOW_HOUR - 1], L.NOW_HOUR - 1);
  assert.equal(L.untilNow(kwh).includes(L.NOW_HOUR), false);
});

test('forecastPeak finds the busiest hour of the full day', () => {
  const kwh = Array(24).fill(0.5); kwh[19] = 3.4;
  assert.deepEqual(L.forecastPeak(kwh), {hour: 19, kw: 3.4});
});
