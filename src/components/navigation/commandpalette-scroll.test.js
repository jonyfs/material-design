import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #207: arrow keys move the active row but the list never scrolled, so the active row could be off-screen.
   Offsets are keyed by the option's stable id, so a row whose position did not change keeps its measurement
   across a new query, and a row that moved re-measures through onLayout. */
const src = readFileSync(new URL('./CommandPalette.tsx', import.meta.url), 'utf8');

test('each row records its offset by option id with onLayout', () => {
  assert.match(src, /onLayout=\{\(e: \{nativeEvent: \{layout: \{y: number\}\}\}\) => \{ rowY\.current\[c\.id\] = e\.nativeEvent\.layout\.y; \}\}/);
});

test('the list scrolls to the active row after a keyboard move, using its id', () => {
  assert.match(src, /const y = rowY\.current\[list\[hi\]\?\.id \?\? ''\];/);
  assert.match(src, /if \(!byKey\) return;[\s\S]*?scroller\.current\?\.scrollTo\(\{y: Math\.max\(0, y - 8\), animated: false\}\)/);
});

test('the scroll view has a ref', () => {
  assert.match(src, /<ScrollView ref=\{scroller\}/);
});
