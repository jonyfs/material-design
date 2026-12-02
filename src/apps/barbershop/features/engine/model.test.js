const test = require('node:test');
const assert = require('node:assert');
const m = require('./model');

test('appointment status machine: legal and illegal transitions', () => {
  const legal = [['proposed', 'confirmed'], ['proposed', 'cancelled'], ['confirmed', 'in_service'], ['in_service', 'done'], ['confirmed', 'no_show'], ['no_show', 'confirmed'], ['confirmed', 'cancelled']];
  for (const [a, b] of legal) assert.ok(m.canTransition(a, b), `${a} -> ${b}`);
  const illegal = [['done', 'cancelled'], ['done', 'confirmed'], ['done', 'no_show'], ['cancelled', 'confirmed'], ['in_service', 'cancelled'], ['proposed', 'done'], ['no_show', 'done'], ['confirmed', 'done']];
  for (const [a, b] of illegal) assert.ok(!m.canTransition(a, b), `${a} -> ${b}`);
  assert.deepStrictEqual(m.TRANSITIONS.done, []);
  assert.deepStrictEqual(m.TRANSITIONS.cancelled, []);
  assert.ok(!m.canTransition('nope', 'done'));
  for (const s of m.STATUSES) assert.ok(Array.isArray(m.TRANSITIONS[s]), s);
});

test('isActive: only cancelled and no_show free the slot', () => {
  for (const s of m.STATUSES) assert.strictEqual(m.isActive(s), s !== 'cancelled' && s !== 'no_show', s);
});

test('club transitions follow the study', () => {
  assert.ok(m.canClubTransition('active', 'past_due'));
  assert.ok(m.canClubTransition('past_due', 'suspended'));
  assert.ok(m.canClubTransition('suspended', 'closed'));
  assert.ok(!m.canClubTransition('closed', 'active'));
  assert.ok(!m.canClubTransition('withdrawn', 'active'));
  assert.ok(!m.canClubTransition('active', 'suspended'));
});

test('money: roundDiv is half up and exact for integers', () => {
  assert.strictEqual(m.roundDiv(5, 2), 3);
  assert.strictEqual(m.roundDiv(4, 2), 2);
  assert.strictEqual(m.roundDiv(7, 3), 2);
  assert.strictEqual(m.roundDiv(0, 5), 0);
  assert.strictEqual(m.roundDiv(-5, 2), -3);
  assert.strictEqual(m.pct(3250, 1500), 488);
  assert.strictEqual(m.pct(1000, 0), 0);
});

test('money: allocate keeps every cent and sends the remainder to the chosen part', () => {
  assert.deepStrictEqual(m.allocate(100, [1, 1, 1]), [33, 33, 34]);
  assert.deepStrictEqual(m.allocate(100, [1, 1, 1], 0), [34, 33, 33]);
  assert.deepStrictEqual(m.allocate(0, [3, 1]), [0, 0]);
  // all-zero weights: nobody has a claim, so the whole total stays with the remainder part (the shop)
  assert.deepStrictEqual(m.allocate(500, [0, 0, 0]), [0, 0, 500]);
  assert.deepStrictEqual(m.allocate(500, [0, 0, 0], 1), [0, 500, 0]);
  for (const total of [1, 7, 99, 12345]) assert.strictEqual(m.allocate(total, [5, 3, 2]).reduce((a, b) => a + b, 0), total);
});

test('money: isMoney accepts only safe integers', () => {
  assert.ok(m.isMoney(0) && m.isMoney(-5) && m.isMoney(1234));
  for (const bad of [1.5, NaN, Infinity, '3', null, undefined, 2 ** 60]) assert.ok(!m.isMoney(bad), String(bad));
});

test('money: formatMoney goes through Intl and is never stored', () => {
  assert.strictEqual(m.formatMoney(123456, 'USD'), '$1,234.56');
  assert.ok(m.formatMoney(-500, 'EUR', 'en-US').includes('5.00'));
  assert.ok(m.formatMoney(100000, 'GBP').includes('1,000.00'));
  assert.strictEqual(m.minorDigits('JPY'), 0);
  assert.strictEqual(m.minorDigits('USD'), 2);
});

test('time: day arithmetic on day keys', () => {
  assert.strictEqual(m.addDays('2026-02-28', 1), '2026-03-01');
  assert.strictEqual(m.addDays('2026-01-01', -1), '2025-12-31');
  assert.strictEqual(m.weekdayOf('2026-06-15'), 1);
  assert.strictEqual(m.daysBetween('2026-06-15', '2026-06-20'), 5);
  assert.deepStrictEqual(m.dayRange('2026-06-29', '2026-07-02'), ['2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02']);
});

test('time: local day bucket follows the zone, not UTC', () => {
  const t = Date.UTC(2026, 5, 15, 3, 30);
  assert.strictEqual(m.localDayKey('America/New_York', t), '2026-06-14');
  assert.strictEqual(m.localDayKey('Australia/Sydney', t), '2026-06-15');
  assert.strictEqual(m.localDayKey('Europe/London', t), '2026-06-15');
  const p = m.localParts('America/New_York', Date.UTC(2026, 5, 15, 13, 45));
  assert.deepStrictEqual([p.dayKey, p.minuteOfDay, p.weekday], ['2026-06-15', 9 * 60 + 45, 1]);
});

test('time: zonedToUtc round-trips and honours the offset', () => {
  assert.strictEqual(m.zonedToUtc('America/New_York', '2026-06-15', 9 * 60), Date.UTC(2026, 5, 15, 13, 0));
  assert.strictEqual(m.zonedToUtc('America/New_York', '2026-01-15', 9 * 60), Date.UTC(2026, 0, 15, 14, 0));
  assert.strictEqual(m.zonedToUtc('Australia/Sydney', '2026-06-15', 9 * 60), Date.UTC(2026, 5, 14, 23, 0));
  for (const tz of ['America/New_York', 'Europe/Berlin', 'Australia/Sydney']) {
    for (const day of ['2026-03-07', '2026-03-08', '2026-03-29', '2026-04-05', '2026-10-25']) {
      for (const min of [0, 8 * 60, 9 * 60, 13 * 60 + 15, 23 * 60 + 45]) {
        const p = m.localParts(tz, m.zonedToUtc(tz, day, min));
        if (p.dayKey === day) assert.strictEqual(p.minuteOfDay, min, `${tz} ${day} ${min}`);
      }
    }
  }
});

test('time: DST day buckets (New York, 2026-03-08 has 23 hours)', () => {
  const tz = 'America/New_York';
  const start = m.startOfLocalDay(tz, '2026-03-08');
  const next = m.startOfLocalDay(tz, '2026-03-09');
  assert.strictEqual((next - start) / 3600000, 23);
  assert.strictEqual(m.localDayKey(tz, next - 1), '2026-03-08');
  assert.strictEqual(m.localDayKey(tz, next), '2026-03-09');
  assert.strictEqual((m.startOfLocalDay(tz, '2026-03-08') - m.startOfLocalDay(tz, '2026-03-07')) / 3600000, 24);
  // every hour from the day before to the day after lands in exactly one bucket, in order
  let last = '';
  const counts = {};
  for (let t = m.startOfLocalDay(tz, '2026-03-07'); t < m.startOfLocalDay(tz, '2026-03-10'); t += 3600000) {
    const k = m.localDayKey(tz, t);
    assert.ok(k >= last, 'buckets never go backwards');
    last = k;
    counts[k] = (counts[k] || 0) + 1;
  }
  assert.deepStrictEqual(counts, {'2026-03-07': 24, '2026-03-08': 23, '2026-03-09': 24});
});

test('time: DST day buckets in the other directions (Sydney autumn has 25 hours, London spring 23)', () => {
  const syd = 'Australia/Sydney';
  assert.strictEqual((m.startOfLocalDay(syd, '2026-04-06') - m.startOfLocalDay(syd, '2026-04-05')) / 3600000, 25);
  const lon = 'Europe/London';
  assert.strictEqual((m.startOfLocalDay(lon, '2026-03-30') - m.startOfLocalDay(lon, '2026-03-29')) / 3600000, 23);
});

test('time: 9:00 local stays 9:00 local across a DST change while UTC moves', () => {
  const tz = 'America/New_York';
  const before = m.zonedToUtc(tz, '2026-03-07', 9 * 60);
  const after = m.zonedToUtc(tz, '2026-03-09', 9 * 60);
  assert.strictEqual(after - before, 47 * 3600000);
  assert.strictEqual(m.localParts(tz, before).minuteOfDay, 540);
  assert.strictEqual(m.localParts(tz, after).minuteOfDay, 540);
});

test('ids come from monotonic counters', () => {
  const next = m.idFactory('om');
  assert.deepStrictEqual([next('ap'), next('ap'), next('cu')], ['om_ap1', 'om_ap2', 'om_cu1']);
});

test('the entity list covers the 49 entities of the study plus payout and price_agreement; every foreign key names a known table', () => {
  assert.strictEqual(m.ENTITIES.length, 51);
  assert.strictEqual(m.ENTITIES.filter((e) => e.study).length, 49);
  const keys = new Set(m.ENTITIES.map((e) => e.key));
  assert.strictEqual(keys.size, 51);
  for (const [t, , target] of m.FOREIGN_KEYS) {
    assert.ok(keys.has(t), t);
    assert.ok(keys.has(target), target);
  }
});

test('ASCII helper rejects anything outside 7 bits', () => {
  assert.ok(m.isAscii('Plain text 123 !?'));
  assert.ok(!m.isAscii(`caf${String.fromCharCode(233)}`));
  assert.ok(!m.isAscii(`a${String.fromCharCode(0x202f)}b`));
});

test('money: allocate rejects input that would lose or invent cents', () => {
  assert.throws(() => m.allocate(100, []), RangeError, 'empty weights have nowhere to put the total');
  assert.throws(() => m.allocate(100, [1, -1]), RangeError, 'negative weight');
  assert.throws(() => m.allocate(100, [1, Number.NaN]), RangeError, 'NaN weight');
  assert.throws(() => m.allocate(100, [1, 1], 2), RangeError, 'remainder index outside the parts');
  assert.throws(() => m.allocate(1.5, [1, 1]), RangeError, 'total must be an integer');
});
