import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* Under RTL the day columns run right to left, so a bar that starts on day index i must be placed from
   the right edge. A physical `left` puts it on the wrong side (both the all-day bars and the month chips). */
const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');

test('all-day bars mirror their day index in RTL', () => {
  assert.match(src, /props\.rtl \? \{right: b\.start \* colW \+ 2\} : \{left: b\.start \* colW \+ 2\}/);
});

test('month chips mirror their day index in RTL', () => {
  assert.match(src, /props\.rtl \? \{right: b\.start \* cellW \+ 2\} : \{left: b\.start \* cellW \+ 2\}/);
});

/* #233: the timeline's hour header is a row, so it mirrors; bars, hour lines, the now line and a tap mirror with it. */
test('timeline bars, hour lines and the now line mirror in RTL', () => {
  assert.match(src, /const atX = \(x: number\) => \(rtl \? \{right: x\} : \{left: x\}\)/);
  assert.match(src, /\.\.\.atX\(\(b\.top \/ 60\) \* hourW \+ 1\)/);
  assert.match(src, /\.\.\.atX\(h \* hourW\)/);
  assert.match(src, /\.\.\.atX\(\(CC\.minutesIntoDay\(nowMs, tz\) \/ 60\) \* hourW\)/);
});

test('a tap on an RTL timeline row counts minutes from the right edge', () => {
  assert.match(src, /rtl \? 24 \* hourW - x : x/);
});

/* #233: the toolbar sets a divider colour, so it draws the divider (the web copy's .mdcal-bar has a bottom border). */
test('the toolbar draws its bottom divider', () => {
  assert.match(src, /toolbar: \{[^}]*borderBottomWidth: StyleSheet\.hairlineWidth/);
});
