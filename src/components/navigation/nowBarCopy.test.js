import test from 'node:test';
import assert from 'node:assert/strict';
import {minutesSince, nowBarName} from './nowBarCopy.ts';

const START = Date.UTC(2026, 11, 23, 13, 31, 40);

test('minutes are whole and counted from the start, not from the minute on the clock', () => {
  assert.equal(minutesSince(START, START + 59_999), 0);
  assert.equal(minutesSince(START, START + 60_000), 1);
  assert.equal(minutesSince('2026-12-23T10:31:40-03:00', START + 16 * 60_000), 16);
  assert.equal(minutesSince(START, START + 125 * 60_000), 125);
});
test('a start in the future reads 0; no start and an unreadable one read nothing', () => {
  assert.equal(minutesSince(START, START - 5000), 0);
  for (const bad of [undefined, 'soon', NaN]) assert.equal(minutesSince(bad, START), null);
  assert.equal(minutesSince(START, NaN), null);
});
test('the name says the drawn parts in their order and skips the missing ones', () => {
  assert.equal(nowBarName('Now', 'Alex', '16 min'), 'Now, Alex, 16 min');
  assert.equal(nowBarName('Now', 'Alex', null), 'Now, Alex');
});
