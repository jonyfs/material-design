import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* aria-prohibited-attr (axe, serious): Badge was role text with an accessibilityLabel. The text role prohibits an
   accessible name, and a badge's announcement is a name. The role is image, which takes the name. */
const src = readFileSync(new URL('./Badge.tsx', import.meta.url), 'utf8');

test('the badge takes the image role, which allows its announcement as the name', () => {
  assert.doesNotMatch(src, /accessibilityRole="text"/);
  assert.equal((src.match(/accessibilityRole="image"/g) || []).length, 2);
});
