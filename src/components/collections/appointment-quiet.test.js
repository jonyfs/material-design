import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #218: a quiet card (done, cancelled, no-show) fades the whole root to 0.72 opacity, which drops body text
   below 4.5:1. The quiet state now uses the on-surface-variant role instead, and the root is not faded. */
const src = readFileSync(new URL('./AppointmentCard.tsx', import.meta.url), 'utf8');

test('the card root is not faded', () => {
  assert.doesNotMatch(src, /opacity: 0\.72/);
});

test('the quiet state uses the on-surface-variant role for its text', () => {
  assert.match(src, /const fg = live \? colors\.onPrimaryContainer : quiet \? colors\.onSurfaceVariant : colors\.onSurface;/);
});

/* #415 W3: the text size is always 1 on the web, so no story can see whether the card passes it on. */
test('the card stacks by the system text size, also when only the text size changes', () => {
  assert.match(src, /const \{fontScale\} = useWindowDimensions\(\);/);
  assert.match(src, /offered\.current = width;\s*setCompact\(\(was\) => isCompact\(width, was, fontScale\)\);/);
  assert.match(src, /if \(width != null\) setCompact\(\(was\) => isCompact\(width, was, fontScale\)\);\s*\}, \[fontScale\]\);/);
});
