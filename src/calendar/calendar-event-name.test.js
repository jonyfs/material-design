const test = require('node:test');
const assert = require('node:assert');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {eventName} = require('./calendar-copy');

/* #209, WCAG 2.5.3 Label in Name (axe label-content-name-mismatch): an event's accessible name starts with
   the text the event shows, in the order it shows it. axe drops punctuation and compares words, so
   "Team standup 9:00 AM" on screen must read "team standup 900 am" at the start of the name. */
const words = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
const contains = (name, shown) => words(name).startsWith(words(shown.join(' ')));

const parts = ['Team standup', '9:00 AM – 9:30 AM', 'Monday, November 2', 'Room 4', 'Work'];

test('time grid block: title, then the time range, then the date', () => {
  const shown = ['Team standup', '9:00 AM'];
  const name = eventName(shown, parts);
  assert.strictEqual(name, 'Team standup, 9:00 AM – 9:30 AM, Monday, November 2, Room 4, Work');
  assert.ok(contains(name, shown));
});

test('agenda row: the time range, then the title, then the place it shows', () => {
  const shown = ['9:00 AM – 9:30 AM', 'Team standup', 'Room 4'];
  const name = eventName(shown, parts);
  assert.strictEqual(name, '9:00 AM – 9:30 AM, Team standup, Room 4, Monday, November 2, Work');
  assert.ok(contains(name, shown));
});

test('month chip: start time then title; the range is still spoken after them', () => {
  const shown = ['9:00 AM', 'Team standup'];
  const name = eventName(shown, parts);
  assert.strictEqual(name, '9:00 AM, Team standup, 9:00 AM – 9:30 AM, Monday, November 2, Room 4, Work');
  assert.ok(contains(name, shown));
});

test('a bar that shows only the title keeps the speaking order', () => {
  assert.strictEqual(eventName(['Team standup'], parts), parts.join(', '));
  assert.strictEqual(eventName([], parts), parts.join(', '));
});

test('empty parts are skipped, and a shown item is never spoken twice', () => {
  const p = ['Offsite', 'All day', '', 'Monday, November 2'];
  assert.strictEqual(eventName(['All day', 'Offsite'], p), 'All day, Offsite, Monday, November 2');
});

test('Calendar.tsx builds every event name from what that view shows', () => {
  const src = readFileSync(path.join(__dirname, '../components/expressive/Calendar.tsx'), 'utf8');
  /* the date no longer leads the time: that is what put "Monday, November 2" between title and time */
  assert.doesNotMatch(src, /\$\{fmt\.full\(o\.startKey\)\} · \$\{fmt\.time\(o\.startMs\)\}/);
  assert.match(src, /eventName\(shown, /);
});

/* The web docs copy (docs/components/src/calendar/Calendar.jsx) is plain globals concatenated after
   calendar-ui.js, so node cannot import it. Its `eventName` is cut out of the source and run against
   the shared one: the native and web names must stay word for word the same. */
const webSrc = readFileSync(path.join(__dirname, '../../docs/components/src/calendar/Calendar.jsx'), 'utf8');

test('web Calendar.jsx: its eventName gives the same names as calendar-copy', () => {
  const m = webSrc.match(/function eventName\(shown, parts\) \{[\s\S]*?\n\}/);
  assert.ok(m, 'Calendar.jsx defines eventName(shown, parts)');
  const webEventName = new Function(`${m[0]}; return eventName;`)();
  const cases = [
    [['Team standup', '9:00 AM'], parts],
    [['Team standup', '9:00 AM – 9:30 AM', 'Room 4'], parts],
    [['9:00 AM – 9:30 AM', 'Team standup', 'Room 4'], parts],
    [['9:00 AM', 'Team standup'], parts],
    [['Team standup'], parts],
    [[], parts],
    [['All day', 'Offsite'], ['Offsite', 'All day', '', 'Monday, November 2']],
    [['Nov 2 · 9:00 AM – 9:30 AM', 'Team standup', '3 guests'], parts],
  ];
  for (const [shown, p] of cases) assert.strictEqual(webEventName(shown, p), eventName(shown, p), JSON.stringify(shown));
});

test('web Calendar.jsx: the date no longer leads the time, and every ariaFor call says what its view shows', () => {
  assert.doesNotMatch(webSrc, /\$\{fmt\.full\(o\.startKey\)\} · \$\{fmt\.time\(o\.startMs\)\}/);
  assert.match(webSrc, /return eventName\(shown, parts\);/);
  const calls = webSrc.split('\n').filter((l) => l.includes('ariaFor(') && !l.includes('function ariaFor'));
  assert.ok(calls.length >= 5, `found ${calls.length} ariaFor calls`);
  for (const l of calls) assert.match(l, /ariaFor\([^\n]*, locale, [^)\s]/, l.trim().slice(0, 120));
});
