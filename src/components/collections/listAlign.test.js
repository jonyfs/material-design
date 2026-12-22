import test from 'node:test';
import assert from 'node:assert/strict';
import {passesTwoLines} from './listAlign.ts';

/* Baseline roles: overline 16 (labelSmall), headline 24 (bodyLarge), supporting 20 (bodyMedium). */
test('one or two lines of text keep the slots centred', () => {
  for (const h of [24, 24 + 20, 16 + 24, 24 + 24]) assert.equal(passesTwoLines(h, 24), false, String(h));
});
test('three lines or more align them to the top', () => {
  for (const h of [16 + 24 + 20, 24 + 20 + 20, 24 + 24 + 20]) assert.equal(passesTwoLines(h, 24), true, String(h));
});
test('the threshold follows the text size', () => {
  assert.equal(passesTwoLines(2 * (24 + 20), 24, 2), false);
  assert.equal(passesTwoLines(2 * (16 + 24 + 20), 24, 2), true);
});
test('an unmeasured or unknown height keeps them centred', () => {
  assert.equal(passesTwoLines(0, 24), false);
  assert.equal(passesTwoLines(NaN, 24), false);
  assert.equal(passesTwoLines(60, undefined), true);
});
