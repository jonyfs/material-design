import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #233: with three or more overlapping bookings a fixed 56px timeline row squeezed each bar under one line of text.
   The row grows with its lanes in the native Calendar (its story TimelineOverlapsReadable measures it) and in the web
   docs copy, which node cannot render, so its source is checked here. */
const web = readFileSync(new URL('../../../docs/components/src/calendar/Calendar.jsx', import.meta.url), 'utf8');

test('web docs timeline: a resource row is as tall as its lanes need', () => {
  assert.match(web, /const height = Math\.max\(RH, 8 \+ Math\.max\(1, byRes\.get\(String\(r\.id\)\)\?\.lanes \|\| 1\) \* LANE\);/);
  assert.match(web, /\}, \[resources, byRes\]\);/);
});

test('web docs timeline: rows, tracks and bars use the row height, not the fixed one', () => {
  assert.match(web, /const h = \(row\.height - 8\) \/ L;/);
  assert.doesNotMatch(web, /style=\{\{ top: row\.top, height: RH \}\}/);
  assert.doesNotMatch(web, /style=\{\{ width: 24 \* HW, height: RH \}\}/);
});
