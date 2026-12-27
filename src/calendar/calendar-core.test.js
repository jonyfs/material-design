// Calendar core — unit tests (node:test). Run: node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./calendar-core.js');

const SP = 'America/Sao_Paulo';
const NY = 'America/New_York';
const iso = ms => new Date(ms).toISOString();

/* ── day keys ─────────────────────────────────────────────────────────── */
test('dayKey arithmetic crosses months and years', () => {
  assert.equal(C.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(C.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(C.weekday('2026-11-11'), 3); // quarta
  assert.equal(C.startOfWeek('2026-11-11', 0), '2026-11-08');
  assert.equal(C.startOfWeek('2026-11-11', 1), '2026-11-09');
  assert.equal(C.diffDays('2026-11-01', '2026-12-01'), 30);
  assert.equal(C.isoWeek('2026-01-01'), 1);
  assert.equal(C.isoWeek('2027-01-01'), 53);
});

/* ── time zones ───────────────────────────────────────────────────────── */
test('zoned parts and back, in São Paulo', () => {
  const ms = Date.UTC(2026, 10, 11, 15, 30);
  const z = C.zoned(ms, SP);
  assert.deepEqual([z.y, z.m, z.d, z.h, z.mi], [2026, 10, 11, 12, 30]);
  assert.equal(C.fromZoned(2026, 10, 11, 12, 30, SP), ms);
  assert.equal(C.keyOf(Date.UTC(2026, 10, 12, 2, 0), SP), '2026-11-11');
});

test('DST gap resolves forward, overlap resolves to the earlier instant', () => {
  // 2026-03-08 02:30 does not exist in New York → 03:30 EDT = 07:30Z
  assert.equal(iso(C.fromZoned(2026, 2, 8, 2, 30, NY)), '2026-03-08T07:30:00.000Z');
  // 2026-11-01 01:30 happens twice → first (EDT) = 05:30Z
  assert.equal(iso(C.fromZoned(2026, 10, 1, 1, 30, NY)), '2026-11-01T05:30:00.000Z');
  // a day with DST change is 23h long
  assert.equal((C.dayStart('2026-03-09', NY) - C.dayStart('2026-03-08', NY)) / 3600000, 23);
});

/* ── view ranges ──────────────────────────────────────────────────────── */
test('view ranges', () => {
  assert.deepEqual(C.viewDays('week', '2026-11-11', { weekStart: 0 }), [
    '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14']);
  assert.deepEqual(C.viewDays('workweek', '2026-11-11', { weekStart: 0 }), [
    '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']);
  assert.deepEqual(C.viewDays('days', '2026-11-11', { days: 3 }), ['2026-11-11', '2026-11-12', '2026-11-13']);
  const month = C.viewDays('month', '2026-11-11', { weekStart: 0 });
  assert.equal(month.length, 42);
  assert.equal(month[0], '2026-11-01');
  assert.equal(C.shiftDate('month', '2026-01-31', 1), '2026-02-28');
  assert.equal(C.shiftDate('week', '2026-11-11', -1), '2026-11-04');
  assert.equal(C.shiftDate('year', '2028-02-29', 1), '2029-02-28');
});

/* ── normalisation ────────────────────────────────────────────────────── */
test('normalize timed and all-day events', () => {
  const t = C.normalize({ id: 'a', title: 'A', start: '2026-11-11T12:00:00-03:00', end: '2026-11-11T13:00:00-03:00' }, SP);
  assert.equal(t.startMs, Date.UTC(2026, 10, 11, 15));
  assert.equal(t.allDay, false);
  assert.equal(t.startKey, '2026-11-11');
  const a = C.normalize({ id: 'b', title: 'B', start: '2026-11-11', end: '2026-11-13', allDay: true }, SP);
  assert.equal(a.allDay, true);
  assert.equal(a.startKey, '2026-11-11');
  assert.equal(a.endKey, '2026-11-13');
  const noEnd = C.normalize({ id: 'c', title: 'C', start: '2026-11-11' }, SP);
  assert.equal(noEnd.allDay, true);
  assert.equal(noEnd.endKey, '2026-11-12');
});

/* ── recurrence ───────────────────────────────────────────────────────── */
const winOf = (a, b) => [C.dayStart(a, SP), C.dayStart(b, SP)];

test('RRULE weekly by day with count', () => {
  const ev = { id: 'r', title: 'Stand-up', start: '2026-11-02T09:00:00-03:00', end: '2026-11-02T09:15:00-03:00', rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=5' };
  const occ = C.expand(C.normalize(ev, SP), ...winOf('2026-11-01', '2026-12-31'), SP);
  assert.deepEqual(occ.map(o => o.startKey), ['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11']);
  assert.equal(C.zoned(occ[4].startMs, SP).h, 9);
  assert.equal(occ[4].endMs - occ[4].startMs, 15 * 60000);
  assert.equal(occ[0].recurringId, 'r');
  assert.notEqual(occ[0].key, occ[1].key);
});

test('RRULE monthly last weekday (BYSETPOS=-1)', () => {
  const ev = { id: 'm', title: 'Fechamento', start: '2026-01-30T17:00:00-03:00', end: '2026-01-30T18:00:00-03:00', rrule: 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=4' };
  const keys = C.expand(C.normalize(ev, SP), ...winOf('2026-01-01', '2026-12-31'), SP).map(o => o.startKey);
  assert.deepEqual(keys, ['2026-01-30', '2026-02-27', '2026-03-31', '2026-04-30']);
});

test('RRULE monthly by -1 monthday and nth weekday; until; interval; exdate', () => {
  const last = { id: 'l', title: 'x', start: '2026-01-31', allDay: true, rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1;UNTIL=20260430' };
  assert.deepEqual(C.expand(C.normalize(last, SP), ...winOf('2026-01-01', '2026-12-31'), SP).map(o => o.startKey),
    ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  const second = { id: 's', title: 'x', start: '2026-11-09T10:00:00-03:00', end: '2026-11-09T11:00:00-03:00', rrule: 'FREQ=MONTHLY;BYDAY=2MO;COUNT=3' };
  assert.deepEqual(C.expand(C.normalize(second, SP), ...winOf('2026-11-01', '2027-03-01'), SP).map(o => o.startKey),
    ['2026-11-09', '2026-12-14', '2027-01-11']);
  const daily = { id: 'd', title: 'x', start: '2026-11-01T08:00:00-03:00', end: '2026-11-01T08:30:00-03:00', rrule: 'FREQ=DAILY;INTERVAL=2', exdates: ['2026-11-05T08:00:00-03:00'] };
  assert.deepEqual(C.expand(C.normalize(daily, SP), ...winOf('2026-11-01', '2026-11-10'), SP).map(o => o.startKey),
    ['2026-11-01', '2026-11-03', '2026-11-07', '2026-11-09']);
});

test('expansion jumps to the window instead of walking from 2016', () => {
  const ev = { id: 'old', title: 'x', start: '2016-01-01T08:00:00-02:00', end: '2016-01-01T09:00:00-02:00', rrule: 'FREQ=DAILY' };
  const norm = C.normalize(ev, SP);
  const win = winOf('2026-11-08', '2026-11-15');
  // Every day the walk visits costs one Date.UTC (keyToUTC inside addDays). Counting those is deterministic;
  // a walk from 2016 makes about 4000 of them, the jump makes a few dozen.
  const realUTC = Date.UTC;
  let utcCalls = 0;
  Date.UTC = (...args) => { utcCalls += 1; return realUTC(...args); };
  let occ;
  try {
    occ = C.expand(norm, ...win, SP);
  } finally {
    Date.UTC = realUTC;
  }
  assert.equal(occ.length, 7);
  assert.equal(C.zoned(occ[0].startMs, SP).h, 8); // wall clock kept across DST rules
  assert.ok(utcCalls < 300, `expansion visited ${utcCalls} day steps, want a jump to the window`);
});

test('overrides replace and cancel occurrences', () => {
  const master = { id: 'w', title: 'Weekly', start: '2026-11-02T10:00:00-03:00', end: '2026-11-02T11:00:00-03:00', rrule: 'FREQ=WEEKLY;COUNT=3' };
  const moved = { id: 'w-2', recurringEventId: 'w', originalStart: '2026-11-09T10:00:00-03:00', title: 'Weekly (moved)', start: '2026-11-10T15:00:00-03:00', end: '2026-11-10T16:00:00-03:00' };
  const gone = { id: 'w-3', recurringEventId: 'w', originalStart: '2026-11-16T10:00:00-03:00', status: 'cancelled', start: '2026-11-16T10:00:00-03:00', end: '2026-11-16T11:00:00-03:00' };
  const idx = C.buildIndex([master, moved, gone], ...winOf('2026-11-01', '2026-11-30'), SP);
  const all = C.queryKeys(idx, C.viewDays('days', '2026-11-01', { days: 30 }));
  assert.deepEqual(all.map(o => [o.startKey, o.title]), [['2026-11-02', 'Weekly'], ['2026-11-10', 'Weekly (moved)']]);
});

test('describeRRule in pt-BR', () => {
  assert.equal(C.describeRRule('FREQ=WEEKLY;BYDAY=MO,WE', 'pt-BR'), 'Semanal: seg, qua');
  assert.equal(C.describeRRule('FREQ=DAILY;INTERVAL=2;COUNT=10', 'pt-BR'), 'A cada 2 dias, 10 vezes');
  assert.equal(C.describeRRule('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', 'pt-BR'), 'Mensal: último dia útil');
});

/* ── index and layout ─────────────────────────────────────────────────── */
test('index buckets multi-day timed events into each day they touch', () => {
  const ev = { id: 'x', title: 'Viagem', start: '2026-11-10T20:00:00-03:00', end: '2026-11-12T10:00:00-03:00' };
  const idx = C.buildIndex([ev], ...winOf('2026-11-01', '2026-11-30'), SP);
  assert.equal(C.queryKeys(idx, ['2026-11-10']).length, 1);
  assert.equal(C.queryKeys(idx, ['2026-11-11']).length, 1);
  assert.equal(C.queryKeys(idx, ['2026-11-12']).length, 1);
  assert.equal(C.queryKeys(idx, ['2026-11-13']).length, 0);
  assert.equal(C.queryKeys(idx, ['2026-11-10', '2026-11-11', '2026-11-12']).length, 1); // de-duplicated
  assert.equal(C.countByDay(idx).get('2026-11-11'), 1);
});

/* #371: a minimum height in minutes, as the native grid asks for a 48dp block */
const dayBoxes = (times, within) => {
  const m = (h, min = 0) => Date.UTC(2026, 10, 12, h, min);
  const occs = times.map(([key, sh, sm, eh, em]) => ({key, startMs: m(sh, sm), endMs: m(eh, em)}));
  return Object.fromEntries(C.layoutDay(occs, m(0), m(24), 60, within).map((b) => [b.occ.key, b]));
};

test('layoutDay: back-to-back short events that would be drawn over each other sit side by side', () => {
  const L = dayBoxes([['a', 9, 0, 9, 15], ['b', 9, 15, 9, 30]]);
  assert.deepStrictEqual([L.a.col, L.b.col, L.a.cols], [0, 1, 2]);
  assert.deepStrictEqual([L.a.height, L.b.height], [60, 60]);
});

test('layoutDay: `within` keeps a stretched block that ends at midnight inside the day, and packs it where it is drawn', () => {
  const L = dayBoxes([['early', 23, 0, 23, 30], ['last', 23, 45, 24, 0]], true);
  assert.deepStrictEqual([L.last.top, L.last.height], [23 * 60, 60]);
  assert.deepStrictEqual([L.early.col, L.last.col, L.last.cols], [0, 1, 2]);
  /* without it, as before: the block runs past the day */
  assert.strictEqual(dayBoxes([['last', 23, 45, 24, 0]]).last.top, 23 * 60 + 45);
});

test('layoutDay packs overlaps side by side and expands into free columns', () => {
  const m = (h, mi = 0) => Date.UTC(2026, 10, 11, h, mi);
  const occs = [
    { key: 'a', startMs: m(9), endMs: m(10) },
    { key: 'b', startMs: m(9, 30), endMs: m(10, 30) },
    { key: 'c', startMs: m(9, 45), endMs: m(11) },
    { key: 'd', startMs: m(10, 30), endMs: m(11) },
    { key: 'e', startMs: m(13), endMs: m(14) },
  ];
  const L = Object.fromEntries(C.layoutDay(occs, m(0), m(24)).map(r => [r.occ.key, r]));
  assert.equal(L.a.cols, 3); assert.equal(L.a.col, 0);
  assert.equal(L.b.col, 1); assert.equal(L.c.col, 2);
  assert.equal(L.d.col, 0); assert.equal(L.d.span, 2); // a's column freed, b ends at 10:30 → d takes cols 0–1
  assert.equal(L.e.cols, 1); assert.equal(L.e.span, 1);
  assert.equal(L.a.top, 9 * 60); assert.equal(L.a.height, 60);
  assert.equal(L.a.cluster, L.d.cluster); assert.notEqual(L.a.cluster, L.e.cluster);
});

test('layoutBars assigns lanes across a week row', () => {
  const week = C.viewDays('week', '2026-11-11', { weekStart: 0 });
  const bars = C.layoutBars([
    { key: 'long', startKey: '2026-11-05', endKey: '2026-11-10' }, // clipped at row start, ends Mon (exclusive Tue)
    { key: 'mid', startKey: '2026-11-09', endKey: '2026-11-12' },
    { key: 'one', startKey: '2026-11-11', endKey: '2026-11-12' },
  ], week);
  const B = Object.fromEntries(bars.map(b => [b.occ.key, b]));
  assert.deepEqual([B.long.start, B.long.span, B.long.lane, B.long.clipStart], [0, 2, 0, true]);
  assert.deepEqual([B.mid.start, B.mid.span, B.mid.lane], [1, 3, 1]);
  assert.deepEqual([B.one.start, B.one.span, B.one.lane], [3, 1, 0]);
});

/* ── natural language ─────────────────────────────────────────────────── */
const NOW = Date.UTC(2026, 10, 11, 13, 0); // qua 11/11/2026 10:00 em SP

test('quick add pt-BR', () => {
  let r = C.parseQuick('almoço com Ana terça 12h', NOW, SP);
  assert.equal(r.title, 'almoço com Ana');
  assert.equal(C.keyOf(r.startMs, SP), '2026-11-17');
  assert.equal(C.zoned(r.startMs, SP).h, 12);
  assert.equal((r.endMs - r.startMs) / 60000, 60);
  r = C.parseQuick('Reunião de produto amanhã das 14h às 15h30 @Sala 2', NOW, SP);
  assert.equal(r.title, 'Reunião de produto');
  assert.equal(r.location, 'Sala 2');
  assert.equal(C.keyOf(r.startMs, SP), '2026-11-12');
  assert.equal((r.endMs - r.startMs) / 60000, 90);
  r = C.parseQuick('Dentista 15/12 9:30 por 45 min', NOW, SP);
  assert.equal(C.keyOf(r.startMs, SP), '2026-12-15');
  assert.equal(C.zoned(r.startMs, SP).mi, 30);
  assert.equal((r.endMs - r.startMs) / 60000, 45);
  r = C.parseQuick('Feriado prolongado sexta', NOW, SP);
  assert.equal(r.allDay, true);
  assert.equal(r.startKey, '2026-11-13');
  r = C.parseQuick('Call with Bob tomorrow 3pm for 30 minutes', NOW, SP);
  assert.equal(r.title, 'Call with Bob');
  assert.equal(C.zoned(r.startMs, SP).h, 15);
  assert.equal((r.endMs - r.startMs) / 60000, 30);
  r = C.parseQuick('Planejamento hoje', NOW, SP);
  assert.equal(r.startKey, '2026-11-11');
});

test('go to date parsing', () => {
  assert.equal(C.parseGoTo('15/03', '2026-11-11'), '2027-03-15'); // next occurrence of that day
  assert.equal(C.parseGoTo('15/03/2026', '2026-11-11'), '2026-03-15');
  assert.equal(C.parseGoTo('próxima sexta', '2026-11-11'), '2026-11-13');
  assert.equal(C.parseGoTo('hoje', '2026-11-11'), '2026-11-11');
  assert.equal(C.parseGoTo('2027-02-01', '2026-11-11'), '2027-02-01');
  assert.equal(C.parseGoTo('março 2027', '2026-11-11'), '2027-03-01');
  assert.equal(C.parseGoTo('banana', '2026-11-11'), null);
});

/* ── free slots, holidays, search ─────────────────────────────────────── */
test('next free slot skips busy time, lunch and weekends', () => {
  const at = (k, h, mi = 0) => C.fromZoned(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8), h, mi, SP);
  const busy = [
    { startMs: at('2026-11-13', 9), endMs: at('2026-11-13', 12) },
    { startMs: at('2026-11-13', 12), endMs: at('2026-11-13', 17, 30) },
  ];
  const from = at('2026-11-13', 8);
  const s = C.nextFreeSlot(busy, from, 60, { tz: SP, start: 9, end: 18, days: [1, 2, 3, 4, 5] });
  assert.equal(iso(s), iso(at('2026-11-16', 9))); // Fri full → Monday 9:00
  const s2 = C.nextFreeSlot(busy, from, 30, { tz: SP, start: 9, end: 18, days: [1, 2, 3, 4, 5] });
  assert.equal(iso(s2), iso(at('2026-11-13', 17, 30)));
});

test('Brazilian holidays including Easter-based ones', () => {
  const h = C.holidaysBR(2026);
  assert.equal(h.get('2026-11-20').name, 'Dia da Consciência Negra');
  assert.equal(h.get('2026-04-03').name, 'Sexta-feira Santa'); // Easter 2026-04-05
  assert.equal(h.get('2026-02-17').type, 'optional'); // Carnaval
  assert.equal(h.get('2026-06-04').name, 'Corpus Christi');
});

test('search syntax with diacritics-insensitive matching', () => {
  const ev = { title: 'Revisão de Design', location: 'Sala 2', attendees: [{ name: 'Ana Souza' }], calendarId: 'work', status: 'tentative' };
  const cals = { work: { name: 'Trabalho' } };
  assert.ok(C.matchQuery(ev, 'revisao', cals));
  assert.ok(C.matchQuery(ev, 'com:ana local:sala design', cals));
  assert.ok(C.matchQuery(ev, 'cal:trab', cals));
  assert.ok(C.matchQuery(ev, 'status:tentativo', cals));
  assert.ok(!C.matchQuery(ev, 'com:bruno', cals));
});

/* ── ICS ──────────────────────────────────────────────────────────────── */
test('ICS round trip', () => {
  const evs = [
    { id: 'i1', title: 'Café; com, Ana', start: '2026-11-11T12:00:00Z', end: '2026-11-11T13:00:00Z', location: 'Padaria', rrule: 'FREQ=WEEKLY;COUNT=2' },
    { id: 'i2', title: 'Viagem', start: '2026-11-20', end: '2026-11-23', allDay: true },
  ];
  const text = C.toICS(evs, SP);
  assert.match(text, /BEGIN:VCALENDAR/);
  assert.match(text, /SUMMARY:Café\\; com\\, Ana/);
  assert.match(text, /DTSTART;VALUE=DATE:20261120/);
  const back = C.parseICS(text, SP);
  assert.equal(back.length, 2);
  assert.equal(back[0].title, 'Café; com, Ana');
  assert.equal(new Date(back[0].start).getTime(), Date.UTC(2026, 10, 11, 12));
  assert.equal(back[0].rrule, 'FREQ=WEEKLY;COUNT=2');
  assert.equal(back[1].allDay, true);
  assert.equal(back[1].end, '2026-11-23');
  const tzid = C.parseICS('BEGIN:VEVENT\r\nUID:z\r\nDTSTART;TZID=America/New_York:20260310T090000\r\nDTEND;TZID=America/New_York:20260310T100000\r\nSUMMARY:Lon\r\n g line\r\nEND:VEVENT', SP);
  assert.equal(tzid[0].title, 'Long line');
  assert.equal(new Date(tzid[0].start).getTime(), Date.UTC(2026, 2, 10, 13));
});

/* ── colours and list virtualisation ──────────────────────────────────── */
test('event colours keep 4.5:1 text contrast in both modes', () => {
  for (const hex of ['#0b57d0', '#e8710a', '#188038', '#d93025', '#9334e6', '#f9ab00', '#000000', '#ffffff']) {
    for (const mode of ['light', 'dark']) {
      const c = C.eventColors(hex, mode);
      assert.ok(C.contrast(c.bg, c.fg) >= 4.5, `${hex} ${mode} ${c.bg}/${c.fg} = ${C.contrast(c.bg, c.fg)}`);
    }
  }
});

test('list rows: windowing finds rows by offset in O(log n)', () => {
  const groups = [];
  for (let d = 0; d < 1000; d++) groups.push({ key: C.addDays('2026-01-01', d), items: Array.from({ length: 5 }, (_, i) => ({ key: d + ':' + i })) });
  const rows = C.listRows(groups, { header: 40, row: 56 });
  assert.equal(rows.length, 6000);
  assert.equal(rows.total, 1000 * (40 + 5 * 56));
  const [a, b] = C.visibleRange(rows, 320 * 500 + 10, 600, 0);
  assert.equal(rows[a].type, 'header');
  assert.equal(rows[a].dayKey, C.addDays('2026-01-01', 500));
  assert.ok(b - a < 20);
});

test('scale: index 50k events and query a week quickly', () => {
  const evs = [];
  const base = C.dayStart('2026-01-01', SP);
  for (let i = 0; i < 50000; i++) {
    const s = base + Math.floor(i / 140) * 86400000 + (8 + (i % 10)) * 3600000 + (i % 4) * 900000;
    evs.push({ id: 'e' + i, title: 'Evento ' + i, start: s, end: s + 45 * 60000, calendarId: 'c' + (i % 5) });
  }
  let t0 = Date.now();
  const idx = C.buildIndex(evs, base, base + 400 * 86400000, SP);
  const build = Date.now() - t0;
  t0 = Date.now();
  const week = C.queryKeys(idx, C.viewDays('week', '2026-06-10', { weekStart: 0 }));
  const q = Date.now() - t0;
  assert.ok(week.length > 900 && week.length < 1000, String(week.length));
  assert.ok(build < 1500, 'build ' + build + 'ms');
  assert.ok(q < 30, 'query ' + q + 'ms');
});

test('prepare + rangeIndex: same answer as buildIndex, navigation stays cheap', () => {
  const evs = [];
  const base = C.dayStart('2026-01-01', SP);
  for (let i = 0; i < 50000; i++) {
    const s = base + Math.floor(i / 140) * 86400000 + (8 + (i % 10)) * 3600000;
    evs.push({ id: 'e' + i, title: 'E' + i, start: s, end: s + (i % 97 === 0 ? 3 * 86400000 : 45 * 60000) });
  }
  evs.push({ id: 'rec', title: 'Daily', start: '2025-06-01T09:00:00-03:00', end: '2025-06-01T09:15:00-03:00', rrule: 'FREQ=DAILY' });
  evs.push({ id: 'rec-x', recurringEventId: 'rec', originalStart: '2026-06-10T09:00:00-03:00', title: 'Daily (moved)', start: '2026-06-10T11:00:00-03:00', end: '2026-06-10T11:15:00-03:00' });
  let t0 = Date.now();
  const P = C.prepare(evs, SP);
  const prep = Date.now() - t0;
  const keys = C.viewDays('week', '2026-06-10', { weekStart: 0 });
  const from = C.dayStart(keys[0], SP); const to = C.dayStart(C.addDays(keys[6], 1), SP);
  t0 = Date.now();
  let idx;
  for (let n = 0; n < 20; n++) idx = C.rangeIndex(P, from - n * 7 * 86400000, to - n * 7 * 86400000, SP);
  const nav = (Date.now() - t0) / 20;
  idx = C.rangeIndex(P, from, to, SP);
  const ref = C.buildIndex(evs, from, to, SP);
  const a = C.queryKeys(idx, keys).map(o => o.key).sort();
  const b = C.queryKeys(ref, keys).map(o => o.key).sort();
  assert.deepEqual(a, b);
  assert.ok(a.includes('rec::2026-06-10') === false && C.queryKeys(idx, ['2026-06-10']).some(o => o.title === 'Daily (moved)'));
  assert.ok(prep < 1500, 'prepare ' + prep + 'ms');
  assert.ok(nav < 25, 'navigate ' + nav + 'ms');
  assert.equal(idx.all.length, new Set(idx.all.map(o => o.key)).size);
});

/* ── edits: ops, undo, recurrence scopes ──────────────────────────────── */
test('applyOps returns the next list and an exact inverse', () => {
  const evs = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }];
  const { next, inverse } = C.applyOps(evs, [{ op: 'put', event: { id: 'a', title: 'A2' } }, { op: 'del', id: 'b' }, { op: 'put', event: { id: 'c', title: 'C' } }]);
  assert.deepEqual(next.map(e => e.id + e.title), ['aA2', 'cC']);
  const back = C.applyOps(next, inverse).next;
  assert.deepEqual(back.map(e => e.id + e.title).sort(), ['aA', 'bB']);
});

test('recurring edit scopes: this, following, all', () => {
  const master = { id: 'w', title: 'Weekly', start: '2026-11-02T13:00:00.000Z', end: '2026-11-02T14:00:00.000Z', rrule: 'FREQ=WEEKLY;COUNT=10' };
  const idx = C.buildIndex([master], C.dayStart('2026-11-01', SP), C.dayStart('2026-12-01', SP), SP);
  const occ = C.queryKeys(idx, ['2026-11-16'])[0];
  const plus1h = { start: new Date(occ.startMs + 3600000).toISOString(), end: new Date(occ.endMs + 3600000).toISOString() };

  let ops = C.editOccurrence([master], occ, plus1h, 'this', SP);
  let next = C.applyOps([master], ops).next;
  let week = C.queryKeys(C.buildIndex(next, C.dayStart('2026-11-01', SP), C.dayStart('2026-12-01', SP), SP), C.viewDays('days', '2026-11-01', { days: 30 }));
  assert.equal(week.length, 5);
  assert.equal(C.zoned(week.find(o => o.startKey === '2026-11-16').startMs, SP).h, 11);
  assert.equal(C.zoned(week.find(o => o.startKey === '2026-11-23').startMs, SP).h, 10);

  ops = C.editOccurrence([master], occ, plus1h, 'following', SP);
  next = C.applyOps([master], ops).next;
  assert.equal(next.length, 2);
  assert.match(next.find(e => e.id === 'w').rrule, /UNTIL=20261115/);
  week = C.queryKeys(C.buildIndex(next, C.dayStart('2026-11-01', SP), C.dayStart('2026-12-01', SP), SP), C.viewDays('days', '2026-11-01', { days: 30 }));
  assert.deepEqual(week.map(o => C.zoned(o.startMs, SP).h), [10, 10, 11, 11, 11]);

  ops = C.editOccurrence([master], occ, { ...plus1h, title: 'Renamed' }, 'all', SP);
  next = C.applyOps([master], ops).next;
  assert.equal(next.length, 1);
  assert.equal(next[0].title, 'Renamed');
  assert.equal(C.zoned(C.toMs(next[0].start), SP).h, 11);
});

test('recurring delete scopes and single delete', () => {
  const master = { id: 'w', title: 'Weekly', start: '2026-11-02T13:00:00.000Z', end: '2026-11-02T14:00:00.000Z', rrule: 'FREQ=WEEKLY' };
  const single = { id: 's', title: 'One', start: '2026-11-03T13:00:00.000Z', end: '2026-11-03T14:00:00.000Z' };
  const win = [C.dayStart('2026-11-01', SP), C.dayStart('2026-12-01', SP)];
  const keys = C.viewDays('days', '2026-11-01', { days: 30 });
  const occ = C.queryKeys(C.buildIndex([master], ...win, SP), ['2026-11-16'])[0];
  const count = evs => C.queryKeys(C.buildIndex(evs, ...win, SP), keys).length;
  assert.equal(count(C.applyOps([master], C.deleteOccurrence([master], occ, 'this')).next), 4 - 1 + 1); // 5 Mondays in Nov 2026 → 4
  assert.equal(count(C.applyOps([master], C.deleteOccurrence([master], occ, 'following')).next), 2);
  assert.equal(C.applyOps([master], C.deleteOccurrence([master], occ, 'all')).next.length, 0);
  const sOcc = C.normalize(single, SP);
  assert.equal(C.applyOps([single], C.deleteOccurrence([single], sOcc, 'this')).next.length, 0);
});
