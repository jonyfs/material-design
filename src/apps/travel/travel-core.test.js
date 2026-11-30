const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('./travel-core');

test('nights counts calendar days with UTC math, across DST changes and month ends', () => {
  assert.equal(t.nights('2026-06-15', '2026-06-18'), 3);
  assert.equal(t.nights('2026-06-15', '2026-06-15'), 0);
  assert.equal(t.nights('2026-06-18', '2026-06-15'), 0);
  assert.equal(t.nights('2026-03-28', '2026-03-30'), 2);
  assert.equal(t.nights('2026-10-24', '2026-10-26'), 2);
  assert.equal(t.nights('2028-02-28', '2028-03-01'), 2);
  assert.equal(t.nights('bad', '2026-06-15'), 0);
});

test('addDays is exact across month and year ends', () => {
  assert.equal(t.addDays('2026-02-28', 2), '2026-03-02');
  assert.equal(t.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(t.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(t.addDays('2026-06-15', 0), '2026-06-15');
});

test('stayPrice: nights x rooms, tax in basis points, flat fee per night, all integer cents', () => {
  assert.equal(t.stayPrice({nightly: 10000, nights: 3, rooms: 1, taxBp: 1000, feePerNight: 500}), 34500);
  assert.equal(t.stayPrice({nightly: 10000, nights: 0, rooms: 2, taxBp: 1000, feePerNight: 500}), 0);
  assert.equal(t.stayPrice({nightly: 10000, nights: 2, rooms: 0, taxBp: 1000, feePerNight: 500}), 0);
  assert.equal(t.stayPrice({nightly: 9999, nights: 1, rooms: 1, taxBp: 825, feePerNight: 0}), 10824);
});

test('cancelPct thresholds are exact: 7+ days full, 3 to 6 half, under 3 none', () => {
  assert.equal(t.cancelPct(30), 100);
  assert.equal(t.cancelPct(7), 100);
  assert.equal(t.cancelPct(6), 50);
  assert.equal(t.cancelPct(3), 50);
  assert.equal(t.cancelPct(2), 0);
  assert.equal(t.cancelPct(0), 0);
  assert.equal(t.cancelPct(-4), 0);
});

test('refundParts credit what was paid, remainder on the last part, never more than paid', () => {
  assert.deepEqual(t.refundParts([10000, 2000, 500], 100), [10000, 2000, 500]);
  assert.deepEqual(t.refundParts([10000, 2000, 500], 0), [0, 0, 0]);
  const half = t.refundParts([1001, 1001, 1001], 50);
  assert.equal(half.reduce((a, b) => a + b, 0), Math.round(3003 * 0.5));
  assert.ok(half.every((v, i) => v <= [1001, 1001, 1001][i]));
  assert.deepEqual(t.refundParts([], 50), []);
  assert.deepEqual(t.refundParts([100], 150), [100]);
  assert.deepEqual(t.refundParts([100], -5), [0]);
});

test('convert uses a fixed-point rate, rounds half up, rejects negatives and non finite', () => {
  assert.equal(t.convert(10000, 920000), 9200);
  assert.equal(t.convert(1, 500000), 1);
  assert.equal(t.convert(0, 920000), 0);
  assert.equal(t.convert(-1, 920000), null);
  assert.equal(t.convert(Infinity, 920000), null);
  assert.equal(t.convert(100, NaN), null);
  assert.equal(t.convert(100, 0), 0);
});

test('parseAmount: positive, two decimals, capped', () => {
  assert.equal(t.parseAmount('12.5'), 1250);
  assert.equal(t.parseAmount('$1,200'), 120000);
  for (const bad of ['', '0', '-1', 'abc', '1e999', 'Infinity', '1.234', '99999999']) assert.ok(Number.isNaN(t.parseAmount(bad)), bad);
});

test('validateTrip reports each bad field and accepts a good one', () => {
  const ok = {name: 'Summer escape', dest: 'd1', start: '2026-07-01', end: '2026-07-05', travellers: 2};
  assert.deepEqual(t.validateTrip(ok), {});
  assert.ok(t.validateTrip({...ok, name: ' '}).name);
  assert.ok(t.validateTrip({...ok, dest: ''}).dest);
  assert.ok(t.validateTrip({...ok, end: '2026-07-01'}).end);
  assert.ok(t.validateTrip({...ok, start: ''}).start);
  assert.ok(t.validateTrip({...ok, travellers: 0}).travellers);
  assert.ok(t.validateTrip({...ok, travellers: 99}).travellers);
});

test('points, formatMinutes, plural', () => {
  assert.equal(t.points(0), 0);
  assert.equal(t.points(12999), 129);
  assert.equal(t.formatMinutes(17 * 60 + 30), '17:30');
  assert.equal(t.formatMinutes(7 * 60 + 5), '07:05');
  assert.equal(t.plural(1, 'night'), '1 night');
  assert.equal(t.plural(0, 'night'), '0 nights');
});
