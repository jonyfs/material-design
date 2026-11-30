import test from 'node:test';
import assert from 'node:assert/strict';
import {isIsoDate, inputState, shouldNotifyInvalid} from './dateInput.ts';

test('real dates are accepted, rolled-over and malformed ones are not', () => {
  assert.equal(isIsoDate('2026-10-02'), true);
  assert.equal(isIsoDate('2024-02-29'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('2026-13-40'), false);
  assert.equal(isIsoDate('2026-1-2'), false);
});
test('an invalid typed date is flagged only once it is full length', () => {
  assert.equal(inputState('2026-1'), 'typing');
  assert.equal(inputState('2026-13-40'), 'invalid');
  assert.equal(inputState('2026-10-02'), 'valid');
  assert.equal(inputState(''), 'empty');
});
test('an error forced by the consumer wins over a valid or empty text', () => {
  assert.equal(inputState('2026-10-02', true), 'invalid');
  assert.equal(inputState('', true), 'invalid');
});

test('year 0000 is not a date', () => {
  assert.equal(isIsoDate('0000-01-01'), false);
  assert.equal(isIsoDate('0001-01-01'), true);
});
test('onInvalid fires only on the transition into invalid, not on every later keystroke', () => {
  assert.equal(shouldNotifyInvalid(false, true), true);
  assert.equal(shouldNotifyInvalid(true, true), false);
  assert.equal(shouldNotifyInvalid(true, false), false);
  assert.equal(shouldNotifyInvalid(false, false), false);
});
