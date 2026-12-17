import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #209: out-of-month days, mini-month days and past agenda rows were dimmed with opacity, which pulls text under
   4.5:1 (mini month: onSurface at 0.6 is 4.42:1 at 11px). Dimming uses the onSurfaceVariant role instead. */
const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');

test('no day number or agenda row is dimmed with opacity', () => {
  assert.doesNotMatch(src, /opacity: out && !isToday \? 0\.7 : 1/);
  assert.doesNotMatch(src, /opacity: out \? 0\.6 : 1/);
  assert.doesNotMatch(src, /opacity: o\.endMs < nowMs \? 0\.7 : 1/);
});

test('the mini month and past agenda rows dim with onSurfaceVariant', () => {
  assert.match(src, /inView \? colors\.onSecondaryContainer : out \? colors\.onSurfaceVariant : colors\.onSurface/);
  assert.match(src, /color: o\.endMs < nowMs \? colors\.onSurfaceVariant : colors\.onSurface/);
});

/* label-content-name-mismatch: the week day header shows the weekday and day number, so its name starts with them. */
test('the day header name starts with the weekday and day number it shows', () => {
  assert.match(src, /accessibilityLabel=\{`\$\{fmt\.wd\(k\)\} \$\{fmt\.dnum\(k\)\}, \$\{S\.dayView\(fmt\.full\(k\)\)\}`/);
});

test('on web the weekday text ends with a zero-width absolute space, so a label check reads "Mon 9"', () => {
  assert.match(src, /\{fmt\.wd\(k\)\}\{Platform\.OS === 'web' \? <Text style=\{styles\.labelGap\}>\{' '\}<\/Text> : null\}/);
  assert.match(src, /labelGap: \{position: 'absolute'\}/);
});
