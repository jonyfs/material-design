import test from 'node:test';
import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';

/* #265 N2: sample apps clipped a Card with `style={{overflow: 'hidden'}}`. The card's own 16dp padding then
   inset the image, and on iOS the clip would cancel an elevated card's shadow. Card clips itself through
   `media` or `clip`. */
test('no sample-app Card clips itself through style', () => {
  const offenders = [];
  for (const file of globSync('src/apps/**/*.tsx')) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/<Card\b[^>]*>/g)) if (/overflow:\s*'hidden'/.test(m[0])) offenders.push(`${file}: ${m[0]}`);
  }
  assert.deepEqual(offenders, []);
});
