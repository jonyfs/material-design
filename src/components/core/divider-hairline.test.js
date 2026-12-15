import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* The Divider docblock says a rule is StyleSheet.hairlineWidth, not 1dp: on a 3x screen 1dp is three
   device pixels. Both orientations must use it. */
const src = readFileSync(new URL('./Divider.tsx', import.meta.url), 'utf8');

test('the vertical rule uses hairlineWidth, not 1dp', () => {
  assert.match(src, /width: StyleSheet\.hairlineWidth/);
  assert.doesNotMatch(src, /\{width: 1,/);
});

test('the horizontal rule uses hairlineWidth, not 1dp', () => {
  assert.match(src, /height: StyleSheet\.hairlineWidth/);
  assert.doesNotMatch(src, /\{height: 1,/);
});
