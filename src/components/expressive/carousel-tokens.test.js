import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #211: the item radius was a raw 28 and a press gave no feedback. The radius is the extraLarge shape token,
   and each item draws the shared state layer between its media and its caption. */
const src = readFileSync(new URL('./Carousel.tsx', import.meta.url), 'utf8');

test('the item radius comes from the shape token', () => {
  assert.doesNotMatch(src, /borderRadius: 28/);
  assert.match(src, /borderRadius: shape\.extraLarge/);
});

test('each item draws a state layer', () => {
  assert.match(src, /<StateLayer color=\{colors\.onSurface\} radius=\{shape\.extraLarge\} pressed=\{pressed\} hovered=\{hovered\} focused=\{focused\} \/>/);
});
