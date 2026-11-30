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

import {inputCaret} from './focusReset.js';

test('web: the caret takes the given colour (react-native-web ignores cursorColor)', () => {
  assert.deepEqual(inputCaret(true, '#6750a4'), {caretColor: '#6750a4'});
});

test('native: no caret style, cursorColor stays in charge', () => {
  assert.equal(inputCaret(false, '#6750a4'), null);
});
