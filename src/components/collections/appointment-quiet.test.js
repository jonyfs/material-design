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
