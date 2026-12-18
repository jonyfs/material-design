import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #215 (axe aria-required-parent / aria-required-children, critical): a pressable row was a row inside a
   button, so the row lost its table, and the scrolling body was a rowgroup inside a rowgroup. */
const src = readFileSync(new URL('./Grade.tsx', import.meta.url), 'utf8');

test('a pressable row is the row itself, not a row inside a button', () => {
  assert.doesNotMatch(src, /onPress=\{\(\) => onRowPress\(r, ri\)\} accessibilityRole="button"/);
  assert.match(src, /<Pressable key=\{ri\} onPress=\{\(\) => onRowPress\(r, ri\)\} accessibilityRole="row"/);
});

test('the scrolling body is not a second rowgroup', () => {
  assert.doesNotMatch(src, /<ScrollView style=\{\{height\}\} accessibilityRole="rowgroup">/);
});
