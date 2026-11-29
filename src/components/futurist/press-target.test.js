import test from 'node:test';
import assert from 'node:assert/strict';
import {isDisabledTarget} from './press-target.js';

/* A fake element: `closest(sel)` answers for the selectors the helper asks about. */
const el = (matches) => ({closest: (sel) => (sel.split(',').some((s) => matches.includes(s.trim())) ? {} : null)});

test('a focused child marked aria-disabled does not spring', () => {
  assert.equal(isDisabledTarget(el(['[aria-disabled="true"]'])), true);
});
test('a native disabled child does not spring', () => {
  assert.equal(isDisabledTarget(el(['[disabled]'])), true);
});
test('an enabled child springs', () => {
  assert.equal(isDisabledTarget(el([])), false);
});
test('a target without closest (text node, null) is treated as enabled', () => {
  assert.equal(isDisabledTarget(null), false);
  assert.equal(isDisabledTarget({}), false);
});
