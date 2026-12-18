import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* The glyph sits in a fixed px box (width/height = size). With font scaling on, a large system text size grows the
   glyph past that box on device and it is clipped or overlaps its neighbours (#230). Icons are dp, not text, so the
   glyph Text opts out. Native-only prop, so this is checked at source level, as in badge-role.test.js. */
const src = readFileSync(new URL('./Icon.tsx', import.meta.url), 'utf8');

test('the glyph Text does not scale with the system font size', () => {
  const tag = src.match(/<Text \{\.\.\.a11y\}[^>]*>/s);
  assert.ok(tag, 'glyph Text not found');
  assert.match(tag[0], /allowFontScaling=\{false\}/);
});
