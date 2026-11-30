import test from 'node:test';
import assert from 'node:assert/strict';
import {inputFocusReset} from './focusReset.js';

test('web: removes the browser focus outline from the inner input', () => {
  const s = inputFocusReset(true);
  assert.equal(s.outlineStyle, 'none');
  assert.equal(s.outlineWidth, 0);
});

test('native: no style at all, so device inputs are untouched', () => {
  assert.equal(inputFocusReset(false), null);
});
