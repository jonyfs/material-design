const test = require('node:test');
const assert = require('node:assert');
const {mergeLabels, plural, trimYear, bottomInset, clampText} = require('./calendar-copy');

test('mergeLabels: later sources win, blanks and wrong types are ignored', () => {
  const base = {save: 'Save', more: (n) => `+${n} more`};
  const out = mergeLabels(base, {save: 'Keep', more: 'oops'}, {save: '', extra: 'x'}, null, undefined);
  assert.strictEqual(out.save, 'Keep');
  assert.strictEqual(out.more(2), '+2 more');
  assert.strictEqual(out.extra, 'x');
});

test('plural picks the singular only for exactly 1', () => {
  assert.strictEqual(plural(1, 'event', 'events'), '1 event');
  assert.strictEqual(plural(0, 'event', 'events'), '0 events');
  assert.strictEqual(plural(2, 'event', 'events'), '2 events');
});

test('trimYear drops the year of the current year only', () => {
  assert.strictEqual(trimYear('Nov 12 – 14, 2026', 2026), 'Nov 12 – 14');
  assert.strictEqual(trimYear('Nov 12, 2026', 2026), 'Nov 12');
  assert.strictEqual(trimYear('Dec 28, 2026 – Jan 3, 2027', 2026), 'Dec 28, 2026 – Jan 3, 2027');
  assert.strictEqual(trimYear('Nov 12, 2025', 2026), 'Nov 12, 2025');
  assert.strictEqual(trimYear('2026', 2026), '2026');
});

test('bottomInset reserves room for the FAB so it never covers the last row', () => {
  assert.strictEqual(bottomInset(true), 88);
  assert.strictEqual(bottomInset(false), 0);
});

test('clampText cuts at a word boundary when it can and marks the cut', () => {
  assert.strictEqual(clampText('Short', 10), 'Short');
  assert.strictEqual(clampText('Quarterly planning workshop', 16), 'Quarterly…');
  assert.strictEqual(clampText('Supercalifragilistic', 8), 'Superca…');
});
