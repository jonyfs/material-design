import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #207: arrow keys move the active row but the list never scrolled. On each keyboard move the active row and the
   list are measured, and the list scrolls only as far as needed. Positions are not cached (a row that moves without
   resizing is not re-measured on web, so a cached offset goes stale). */
const src = readFileSync(new URL('./CommandPalette.tsx', import.meta.url), 'utf8');

test('the scroll view tracks its offset with onScroll', () => {
  assert.match(src, /onScroll=\{\(e: \{nativeEvent: \{contentOffset: \{y: number\}\}\}\) => \{ scrollY\.current = e\.nativeEvent\.contentOffset\.y; \}\}/);
});

test('each option row is registered by id for measuring', () => {
  assert.match(src, /ref=\{\(r: [^}]*\} \| null\) => \{ rowRefs\.current\[c\.id\] = r; \}\}/);
});

test('a keyboard move measures the list and the active row, and does not cache offsets', () => {
  assert.match(src, /view\.measure\(\(_x, _y, _w, viewH, _px, viewPy\) => \{/);
  assert.match(src, /row\.measure\(\(_rx, _ry, _rw, rowH, _rpx, rowPy\) => \{/);
  assert.doesNotMatch(src, /rowY/);
});

/* Review W1 of #246 (pass 4): the list unmounts on close, so the offset must restart at 0 when it reopens. */
test('opening the palette resets the tracked scroll offset', () => {
  assert.match(src, /if \(open\) \{ scrollY\.current = 0; setQ\(''\);/);
});
