import test from 'node:test';
import assert from 'node:assert';
import {mergeLabels, compactTitle, bottomInset, DEFAULT_LOCALE, showEmptyHint, moreLabel, monthDayName, fillDayNames} from './calendar-copy.js';

test('mergeLabels: later sources win, null and wrong types are ignored', () => {
  const base = {save: 'Save', more: (n) => `+${n} more`};
  const out = mergeLabels(base, {save: 'Keep', more: 'oops'}, {extra: 'x'}, null, undefined);
  assert.strictEqual(out.save, 'Keep');
  assert.strictEqual(out.more(2), '+2 more');
  assert.strictEqual(out.extra, 'x');
});

test('bottomInset reserves room for the FAB so it never covers the last row', () => {
  assert.strictEqual(bottomInset(true), 88);
  assert.strictEqual(bottomInset(false), 0);
});

const d = (s) => new Date(`${s}T12:00:00Z`);
const MONTH = {month: 'long', year: 'numeric'};
const RANGE = {day: 'numeric', month: 'short', year: 'numeric'};
const DAY = {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'};
/* ICU puts thin or no-break spaces around the dash; compare on plain spaces */
const n = (s) => s.replace(/[\s\u202f\u2009]+/g, ' ');

test('compactTitle: the current year is dropped, in every locale, without leaving a dangling word', () => {
  const cases = {
    'pt-BR': {month: 'novembro', range: '12 – 18 de nov.'},
    es: {month: 'noviembre', range: '12–18 nov'},
    ja: {month: '11月', range: '11/12～11/18'},
    en: {month: 'November', range: 'Nov 12 – 18'},
  };
  for (const [loc, want] of Object.entries(cases)) {
    assert.strictEqual(n(compactTitle(loc, MONTH, d('2026-11-12'), undefined, 2026)), want.month, `${loc} month`);
    assert.strictEqual(n(compactTitle(loc, RANGE, d('2026-11-12'), d('2026-11-18'), 2026)), want.range, `${loc} range`);
  }
});

test('compactTitle: a year that is not the current one, or a range across two years, keeps the full title', () => {
  for (const loc of ['pt-BR', 'es', 'ja', 'en']) {
    assert.match(compactTitle(loc, MONTH, d('2025-11-12'), undefined, 2026), /2025/, loc);
    assert.match(compactTitle(loc, RANGE, d('2026-12-28'), d('2027-01-03'), 2026), /2027/, loc);
  }
});

test('compactTitle: no title ends in a connector word', () => {
  for (const loc of ['pt-BR', 'es', 'en']) {
    for (const o of [MONTH, RANGE, DAY]) {
      const s = compactTitle(loc, o, d('2026-11-12'), undefined, 2026);
      assert.doesNotMatch(s, /\b(de|del|of)\s*$/i, `${loc}: ${s}`);
    }
  }
});

test('the default locale is English', () => {
  assert.strictEqual(DEFAULT_LOCALE, 'en');
});

test('mergeLabels: an explicit empty string is a deliberate blank', () => {
  const out = mergeLabels({save: 'Save', more: (n) => `+${n}`}, {save: '', more: ''});
  assert.strictEqual(out.save, '');
  assert.strictEqual(typeof out.more, 'function');
});

test('the empty-state hint only shows when a control to create an event exists', () => {
  assert.strictEqual(showEmptyHint({fab: true, readOnly: false}), true);
  assert.strictEqual(showEmptyHint({fab: false, readOnly: false}), false);
  assert.strictEqual(showEmptyHint({fab: true, readOnly: true}), false);
});

const day = {num: '2', full: 'Monday, November 2, 2026', events: '5 events', more: (n) => `+${n} more`};
test('monthDayName: a cell that shows only its number is named by date, count and holiday', () => {
  assert.strictEqual(monthDayName(day), 'Monday, November 2, 2026, 5 events');
  assert.strictEqual(monthDayName({...day, holiday: 'All Souls'}), 'Monday, November 2, 2026, 5 events, All Souls');
});

test('monthDayName: what the cell shows comes first, in the order it shows it (WCAG 2.5.3)', () => {
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3 more'}), '2, +3 more, Monday, November 2, 2026, 5 events');
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3 more', holiday: 'All Souls', holidayShown: true}), '2, All Souls, +3 more, Monday, November 2, 2026, 5 events');
  assert.strictEqual(monthDayName({...day, holiday: 'All Souls', holidayShown: true}), '2, All Souls, Monday, November 2, 2026, 5 events');
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3 more', holiday: 'All Souls'}), '2, +3 more, Monday, November 2, 2026, 5 events, All Souls');
});

test('monthDayName: a bare "+3" is spoken in full, unless the translation does not start with it', () => {
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3'}), '2, +3 more, Monday, November 2, 2026, 5 events');
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3', more: (n) => `他${n}件`}), '2, +3, Monday, November 2, 2026, 5 events');
});

test('moreLabel: a chip under 72dp shows the bare count, a wider one the full label', () => {
  const more = (n) => `+${n} more`;
  assert.strictEqual(moreLabel(50, 1156, more), '+1156');
  assert.strictEqual(moreLabel(71.9, 3, more), '+3');
  assert.strictEqual(moreLabel(72, 3, more), '+3 more');
  assert.strictEqual(moreLabel(120, 3, more, 1), '+3 more');
});

test('moreLabel: the 72dp threshold grows with the font scale, since the label grows with it', () => {
  const more = (n) => `+${n} more`;
  /* 100dp fits "+3 more" at 1x; at 2x the label is twice as wide, so it needs 144dp */
  assert.strictEqual(moreLabel(100, 3, more, 2), '+3');
  assert.strictEqual(moreLabel(144, 3, more, 2), '+3 more');
  /* a scale below 1 (or a bad value) never shrinks it under 72dp */
  assert.strictEqual(moreLabel(60, 3, more, 0.8), '+3');
  assert.strictEqual(moreLabel(100, 3, more, NaN), '+3 more');
});

test('an app that names only dayView names the list and date-only presses with it too', () => {
  const base = {dayView: (d) => `Open ${d}`, dayList: (d) => `Show ${d} in the list`, dayGo: (d) => `Go to ${d}`};
  const mine = (d) => `Abrir ${d}`;
  const go = (d) => `Ir ${d}`;
  const out = fillDayNames(mergeLabels(base, {dayView: mine, dayGo: go}), base);
  assert.equal(out.dayList, mine);
  assert.equal(out.dayGo, go);
  assert.deepEqual(fillDayNames(mergeLabels(base), base), base);
  assert.deepEqual(fillDayNames(mergeLabels(base, {dayView: 'Open'}), base), base);
});

test('monthDayName: the drawn description follows the holiday, and replaces a count of zero', () => {
  const free = {...day, events: '0 events', count: 0, note: '4 free times'};
  assert.strictEqual(monthDayName(free), '2, 4 free times, Monday, November 2, 2026');
  assert.strictEqual(monthDayName({...free, holiday: 'All Souls', holidayShown: true, hidden: 3, shownMore: '+3 more', count: 3, events: '3 events'}),
    '2, All Souls, 4 free times, +3 more, Monday, November 2, 2026, 3 events');
});

test('monthDayName: the reason a day is unavailable comes last, and is not said twice', () => {
  assert.strictEqual(monthDayName({...day, reason: 'Fully booked'}), 'Monday, November 2, 2026, 5 events, Fully booked');
  assert.strictEqual(monthDayName({...day, count: 0, events: '0 events', note: 'Full', reason: 'Full'}), '2, Full, Monday, November 2, 2026');
  /* a picker has no events to count */
  assert.strictEqual(monthDayName({...day, count: 0, events: '0 events', picking: true}), 'Monday, November 2, 2026');
  assert.strictEqual(monthDayName({...day, count: 0, events: '0 events'}), 'Monday, November 2, 2026, 0 events');
});

test('monthDayName: a selection that no toggle state carries is said after the date', () => {
  assert.strictEqual(monthDayName({...day, selected: 'selected'}), 'Monday, November 2, 2026, selected, 5 events');
  assert.strictEqual(monthDayName({...day, hidden: 3, shownMore: '+3 more', selected: 'selected'}), '2, +3 more, Monday, November 2, 2026, selected, 5 events');
});
