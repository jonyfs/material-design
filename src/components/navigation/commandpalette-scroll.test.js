import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #207: arrow keys move the active row (aria-activedescendant) but the list never scrolled, so the active
   row could be off-screen. The list now scrolls to the active row's measured offset when the change came from the keyboard. */
const src = readFileSync(new URL('./CommandPalette.tsx', import.meta.url), 'utf8');

test('each row records its offset with onLayout', () => {
  assert.match(src, /onLayout=\{\(e: \{nativeEvent: \{layout: \{y: number\}\}\}\) => \{ rowY\.current\[i\] = e\.nativeEvent\.layout\.y; \}\}/);
});

test('the list scrolls to the active row after a keyboard move', () => {
  assert.match(src, /React\.useEffect\(\(\) => \{[\s\S]*?if \(!byKey\) return;[\s\S]*?scroller\.current\?\.scrollTo\(\{y: Math\.max\(0, y - 8\), animated: false\}\)/);
});

test('the scroll view has a ref', () => {
  assert.match(src, /<ScrollView ref=\{scroller\}/);
});

/* Review W1 of #246: offsets from the previous list must not survive a new query or a reopen. */
test('a new query and a reopen clear the recorded row offsets', () => {
  assert.match(src, /onChangeText=\{\(t\) => \{ rowY\.current = \{\}; setQ\(t\);/);
  assert.match(src, /React\.useEffect\(\(\) => \{ if \(open\) \{ rowY\.current = \{\}; setQ\(''\);/);
});
