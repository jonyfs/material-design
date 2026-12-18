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
const time = parts[1];

test('time grid block: title, then the time range, then the date', () => {
  const shown = ['Team standup', '9:00 AM'];
  const name = eventName(shown, parts, time);
  assert.strictEqual(name, 'Team standup, 9:00 AM – 9:30 AM, Monday, November 2, Room 4, Work');
  assert.ok(contains(name, shown));
});

test('agenda row: the time range, then the title, then the place it shows', () => {
  const shown = ['9:00 AM – 9:30 AM', 'Team standup', 'Room 4'];
  const name = eventName(shown, parts, time);
  assert.strictEqual(name, '9:00 AM – 9:30 AM, Team standup, Room 4, Monday, November 2, Work');
  assert.ok(contains(name, shown));
});

test('month chip: start time then title; the range is still spoken after them', () => {
  const shown = ['9:00 AM', 'Team standup'];
  const name = eventName(shown, parts, time);
  assert.strictEqual(name, '9:00 AM, Team standup, 9:00 AM – 9:30 AM, Monday, November 2, Room 4, Work');
  assert.ok(contains(name, shown));
});

test('a bar that shows only the title keeps the speaking order', () => {
  assert.strictEqual(eventName(['Team standup'], parts), parts.join(', '));
  assert.strictEqual(eventName([], parts), parts.join(', '));
});

test('only the time is spoken in place of a shown prefix: other parts that start with it stay where they are', () => {
  /* "Mon" is shown; the date "Monday, November 2" starts with it but is not what the event shows */
  const p = ['T', '9:00 – 9:30', 'Monday, November 2', 'Mon'];
  assert.strictEqual(eventName(['Mon'], p, p[1]), 'Mon, T, 9:00 – 9:30, Monday, November 2');
  /* the time still stands in for its shown start */
  assert.strictEqual(eventName(['9:00'], p, p[1]), '9:00 – 9:30, T, Monday, November 2, Mon');
  /* without a time, nothing is substituted */
  assert.strictEqual(eventName(['Mon'], p), 'Mon, T, 9:00 – 9:30, Monday, November 2');
});

test('empty parts are skipped, and a shown item is never spoken twice', () => {
  const p = ['Offsite', 'All day', '', 'Monday, November 2'];
  assert.strictEqual(eventName(['All day', 'Offsite'], p), 'All day, Offsite, Monday, November 2');
});

test('Calendar.tsx builds every event name from what that view shows', () => {
  const src = readFileSync(path.join(__dirname, '../components/expressive/Calendar.tsx'), 'utf8');
  /* the date no longer leads the time: that is what put "Monday, November 2" between title and time */
  assert.doesNotMatch(src, /\$\{fmt\.full\(o\.startKey\)\} · \$\{fmt\.time\(o\.startMs\)\}/);
  assert.match(src, /eventName\(shown, parts, time\)/);
});

/* The web docs copy (docs/components/src/calendar/Calendar.jsx) is plain globals concatenated after
   calendar-ui.js, so node cannot import it. Its `eventName` is cut out of the source and run against
   the shared one: the native and web names must stay word for word the same. */
const webSrc = readFileSync(path.join(__dirname, '../../docs/components/src/calendar/Calendar.jsx'), 'utf8');

test('web Calendar.jsx: its eventName gives the same names as calendar-copy', () => {
  const m = webSrc.match(/function eventName\(shown, parts, time\) \{[\s\S]*?\n\}/);
  assert.ok(m, 'Calendar.jsx defines eventName(shown, parts, time)');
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
    [['Team standup', '9:00 AM'], parts, time],
    [['9:00 AM', 'Team standup'], parts, time],
    [['Mon'], ['T', '9:00 – 9:30', 'Monday, November 2', 'Mon'], '9:00 – 9:30'],
    [['9:00'], ['T', '9:00 – 9:30', 'Monday, November 2', 'Mon'], '9:00 – 9:30'],
  ];
  for (const [shown, p, t] of cases) assert.strictEqual(webEventName(shown, p, t), eventName(shown, p, t), JSON.stringify(shown));
});

test('web Calendar.jsx: the date no longer leads the time, and every ariaFor call says what its view shows', () => {
  assert.doesNotMatch(webSrc, /\$\{fmt\.full\(o\.startKey\)\} · \$\{fmt\.time\(o\.startMs\)\}/);
  assert.match(webSrc, /return eventName\(shown, parts, time\);/);
  const calls = webSrc.split('\n').filter((l) => l.includes('ariaFor(') && !l.includes('function ariaFor'));
  assert.ok(calls.length >= 5, `found ${calls.length} ariaFor calls`);
  for (const l of calls) assert.match(l, /ariaFor\([^\n]*, locale, [^)\s]/, l.trim().slice(0, 120));
});

/* Storybook renders the native Calendar only, so axe never sees the web copy. Its spans sit side by side in flex
   boxes with no whitespace between them, which a name-in-label check reads as "Team standup9:00 AM" or
   "8:30 AM – 9:30 AMDentist". Each span that another one follows ends with a collapsible space, which is dropped
   at the end of a line and so changes no layout. */
test('web Calendar.jsx: text spans that another span follows end with a space', () => {
  const needles = [
    '<span className="t">{t}{\' \'}</span>', // time grid block: title, then time
    '<span className="t" style={{ WebkitLineClamp: 1 }}>{o.busyOnly ? S.busy : o.title || S.untitled}{h >= 30 ? \' \' : null}</span>', // timeline
    '<span style={{ flex: \'none\', opacity: .85 }}>{fmt.time(o.startMs)}{\' \'}</span>', // month chip: time, then title
    '<span className="tm">{tm}{\' \'}</span>', // list row: time, then title
    '<b>{o.busyOnly ? S.busy : highlight(o.title || S.untitled, query)}{meta && density !== \'compact\' ? \' \' : null}</b>', // list row: title, then meta
  ];
  for (const n of needles) assert.ok(webSrc.includes(n), n);
});

test('web ariaFor speaks "recurring" on the same test as native spokenFor (recurringId != null)', () => {
  /* a truthy test drops "recurring" for a recurringId of 0 or "", which the native name keeps */
  assert.ok(webSrc.includes('if (o.recurringId != null || o.rrule) parts.push(S.recurring);'));
});
