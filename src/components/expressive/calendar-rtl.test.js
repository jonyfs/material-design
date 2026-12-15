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
