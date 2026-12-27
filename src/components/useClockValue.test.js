import test from 'node:test';
import assert from 'node:assert/strict';
import {everyFewSeconds} from './useClockValue.ts';

test('the clock is read again while someone listens, and not after', (t) => {
  t.mock.timers.enable({apis: ['setInterval']});
  let reads = 0;
  const stop = everyFewSeconds(() => { reads += 1; });
  t.mock.timers.tick(60_000);
  assert.ok(reads >= 1, 'a new minute is seen within the minute');
  const seen = reads;
  stop();
  t.mock.timers.tick(60_000);
  assert.equal(reads, seen);
});
