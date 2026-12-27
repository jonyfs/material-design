import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #205 (axe aria-required-children, critical): the carousel list owned buttons directly, and each button's name was
   the label alone while it also showed the supporting text (label-content-name-mismatch). */
const src = readFileSync(new URL('./Carousel.tsx', import.meta.url), 'utf8');

test('each carousel item sits in a listitem', () => {
  assert.match(src, /<Animated\.View key=\{it\.key \?\? i\} accessibilityRole="listitem"/);
});

test('an item is named by what it shows, not by the label alone', () => {
  assert.doesNotMatch(src, /accessibilityLabel=\{it\.label\}/);
});
