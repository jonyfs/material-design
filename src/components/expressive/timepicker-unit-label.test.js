import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #208 (axe label-content-name-mismatch): the unit button shows pad(val), "09", but its name said "currently 9".
   The name must carry the same text the user sees, so a spoken "09" finds the button. */
const src = readFileSync(new URL('./TimePicker.tsx', import.meta.url), 'utf8');

test('the unit button name uses the padded value that is shown', () => {
  assert.match(src, /accessibilityLabel=\{L\.unitButton\(label, pad\(val\)\)\}/);
  assert.match(src, /unitButton: \(label, value\) => `\$\{label\}, currently \$\{value\}`/);
});
