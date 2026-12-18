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
