import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #208: dial ticks show the padded value (01, 05) but were named "Hour 1", "Minute 5", so the visible text was
   not in the name (label-content-name-mismatch on hours 1-9 and minutes 0 and 5). The name uses pad(v) too. */
const src = readFileSync(new URL('./TimePicker.tsx', import.meta.url), 'utf8');

test('a dial tick name contains the padded value it shows', () => {
  assert.match(src, /accessibilityLabel=\{L\.dialNumber\(unit === 'hour' \? L\.hour : L\.minute, pad\(v\)\)\}/);
  assert.match(src, /dialNumber: \(label, value\) => `\$\{label\} \$\{value\}`/);
});
