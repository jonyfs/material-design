import test from 'node:test';
import assert from 'node:assert/strict';
import {isOwnFocusEvent} from './keyboardFocus.js';

test('a focus event of the host itself counts', () => {
  const host = {};
  assert.equal(isOwnFocusEvent({target: host, currentTarget: host}), true);
});

test('a focus event bubbled up from a nested control does not', () => {
  assert.equal(isOwnFocusEvent({target: {}, currentTarget: {}}), false);
});

test('an event whose two ends cannot be compared counts as the host\'s own', () => {
  assert.equal(isOwnFocusEvent({target: 7, currentTarget: {}}), true);
  assert.equal(isOwnFocusEvent({}), true);
  assert.equal(isOwnFocusEvent(undefined), true);
});
