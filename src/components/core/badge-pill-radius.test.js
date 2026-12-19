import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #291 N1: the pill is `minHeight: 16`, so at a large text size it grows taller than 16dp, and a fixed
   `borderRadius: 8` then draws a rounded rectangle instead of a pill. The corner is the theme's full shape. */
const src = readFileSync(new URL('./Badge.tsx', import.meta.url), 'utf8');

test('the pill does not hard-code an 8dp radius', () => {
  const pill = src.match(/pill: \{[^}]*\}/)?.[0] ?? '';
  assert.ok(pill, 'pill style found');
  assert.doesNotMatch(pill, /borderRadius: 8\b/);
});

test('the pill takes the full corner from the theme', () => {
  assert.match(src, /borderRadius: shape\.full/);
});
