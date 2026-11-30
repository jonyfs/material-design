import test from 'node:test';
import assert from 'node:assert/strict';
import {slopFor, targetHeight, MIN_TARGET} from './targetSlop.ts';

test('a control at or above 48dp needs no slop', () => {
  assert.equal(slopFor(48), undefined);
  assert.equal(slopFor(56), undefined);
  assert.equal(slopFor(136), undefined);
});
test('every Button height reaches at least 48dp once the slop is added', () => {
  for (const h of [32, 40, 56, 96, 136]) assert.ok(targetHeight(h, slopFor(h)) >= MIN_TARGET, `height ${h}`);
});
test('xs (32) and s (40) get 8dp and 4dp on each side, vertical only', () => {
  assert.deepEqual(slopFor(32), {top: 8, bottom: 8, left: 0, right: 0});
  assert.deepEqual(slopFor(40), {top: 4, bottom: 4, left: 0, right: 0});
});
test('an odd gap rounds up rather than stopping short of the minimum', () => {
  assert.ok(targetHeight(35, slopFor(35)) >= MIN_TARGET);
});
