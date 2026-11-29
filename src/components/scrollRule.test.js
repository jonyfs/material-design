import test from 'node:test';
import assert from 'node:assert/strict';
import {contentOverflows} from './scrollRule.ts';

test('content taller than the view by more than 1px overflows', () => {
  assert.equal(contentOverflows(100, 200), true);
  assert.equal(contentOverflows(100, 102), true);
});
test('1px of rounding slack does not count as overflow', () => {
  assert.equal(contentOverflows(100, 101), false);
  assert.equal(contentOverflows(100, 100), false);
  assert.equal(contentOverflows(100, 50), false);
});
test('an unmeasured view or content never overflows (no tab stop before layout)', () => {
  assert.equal(contentOverflows(0, 0), false);
  assert.equal(contentOverflows(0, 300), false);
  assert.equal(contentOverflows(300, 0), false);
  assert.equal(contentOverflows(NaN, 300), false);
});
