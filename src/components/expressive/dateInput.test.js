import test from 'node:test';
import assert from 'node:assert/strict';
import {isIsoDate, inputState, shouldNotifyInvalid, blockedReason, typedSelection} from './dateInput.ts';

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

test('a typed real date is checked against isDayDisabled and keeps its reason', () => {
  const closed = (d) => (d === '2026-06-20' ? 'Fully booked' : d === '2026-06-21' ? true : null);
  assert.equal(blockedReason('2026-06-20', closed), 'Fully booked');
  assert.equal(blockedReason('2026-06-21', closed), true);
  assert.equal(blockedReason('2026-06-22', closed), null);
  assert.equal(blockedReason('2026-06-22', undefined), null);
});
test('isDayDisabled is not asked about text that is not a whole real date', () => {
  const asked = [];
  for (const t of ['', '2026-06', '2026-02-30']) assert.equal(blockedReason(t, (d) => { asked.push(d); return true; }), null);
  assert.deepEqual(asked, []);
});

test('an accepted date becomes the selection, and a start past the end of a range drops the end', () => {
  const sel = {start: '2026-06-10', end: '2026-06-15'};
  assert.deepEqual(typedSelection('2026-06-12', sel, null), {start: '2026-06-12', end: '2026-06-15'});
  assert.deepEqual(typedSelection('2026-06-20', sel, null), {start: '2026-06-20', end: null});
});
test('text that is not a whole real date clears the selected start and keeps the end', () => {
  const sel = {start: '2026-03-10', end: '2026-03-18'};
  for (const t of ['2026-03-1', '2026-03', '2', 'abc', '2026-02-30', '']) assert.deepEqual(typedSelection(t, sel, null), {start: null, end: '2026-03-18'});
});
test('a start that is already cleared is not reported again, but emptying the field still is', () => {
  const sel = {start: null, end: null};
  assert.equal(typedSelection('2026-0', sel, null), null);
  assert.deepEqual(typedSelection('', sel, null), {start: null, end: null});
});
test('a blocked date leaves the selection as it is', () => {
  assert.equal(typedSelection('2026-06-20', {start: '2026-06-10', end: null}, 'Fully booked'), null);
});
