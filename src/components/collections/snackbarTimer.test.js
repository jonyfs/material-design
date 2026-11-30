import test from 'node:test';
import assert from 'node:assert/strict';
import {messageDuration, consume, ACTION_MIN_MS} from './snackbarTimer.js';

test('a message without an action uses the host duration', () => {
  assert.equal(messageDuration({}, 6000), 6000);
  assert.equal(messageDuration({}, 4000), 4000);
});
test('a message with an action stays at least 10 s by default', () => {
  assert.equal(ACTION_MIN_MS, 10000);
  assert.equal(messageDuration({action: {label: 'Undo'}}, 6000), 10000);
  assert.equal(messageDuration({action: {label: 'Undo'}}, 15000), 15000);
});
test('an explicit duration always wins, including null (stay until dismissed)', () => {
  assert.equal(messageDuration({duration: 2000, action: {label: 'Undo'}}, 6000), 2000);
  assert.equal(messageDuration({duration: null, action: {label: 'Undo'}}, 6000), null);
});
test('a null host duration keeps the message', () => {
  assert.equal(messageDuration({}, null), null);
  assert.equal(messageDuration({action: {label: 'x'}}, null), null);
});
test('consume subtracts the time already shown and never goes below zero', () => {
  assert.equal(consume(6000, 2500), 3500);
  assert.equal(consume(6000, 9000), 0);
  assert.equal(consume(6000, -5), 6000);
});
