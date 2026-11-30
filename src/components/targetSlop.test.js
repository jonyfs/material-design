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

test('a cap keeps neighbours from overlapping: 4dp each side leaves an 8dp gap shared, not fought over', () => {
  assert.deepEqual(slopFor(32, 48, 4), {top: 4, bottom: 4, left: 0, right: 0});
  /* two chip rows, 32dp tall with an 8dp gap: [top-4, bottom+4] ranges must not overlap */
  const a = {top: 0, h: 32}; const b = {top: 40, h: 32};
  const range = (r) => [r.top - slopFor(32, 48, 4).top, r.top + r.h + slopFor(32, 48, 4).bottom];
  assert.ok(range(a)[1] <= range(b)[0]);
});
test('the cap never grows a slop that is already smaller', () => {
  assert.deepEqual(slopFor(40, 48, 4), {top: 4, bottom: 4, left: 0, right: 0});
  assert.deepEqual(slopFor(44, 48, 4), {top: 2, bottom: 2, left: 0, right: 0});
});

import {minTargetFor, slopBox, targetWidth} from './targetSlop.ts';

test('minTargetFor scales the minimum by the text size, clamped to 1..2', () => {
  assert.equal(minTargetFor(1), 48);
  assert.equal(minTargetFor(1.5), 72);
  assert.equal(minTargetFor(2), 96);
  assert.equal(minTargetFor(3), 96);
  assert.equal(minTargetFor(0.8), 48);
  assert.equal(minTargetFor(undefined), 48);
  assert.equal(minTargetFor(NaN), 48);
});
test('slopFor reaches the scaled minimum at fontScale 1, 1.5 and 2 without changing the control', () => {
  for (const fs of [1, 1.5, 2]) {
    for (const h of [32, 40]) {
      const min = minTargetFor(fs);
      assert.ok(targetHeight(h, slopFor(h, min)) >= min, `h ${h} at ${fs}`);
    }
  }
  assert.deepEqual(slopFor(40, minTargetFor(2)), {top: 28, bottom: 28, left: 0, right: 0});
});
test('slopBox lifts both axes and honours a cap per axis', () => {
  assert.deepEqual(slopBox(18, 18), {top: 15, bottom: 15, left: 15, right: 15});
  assert.equal(targetWidth(18, slopBox(18, 18)), 48);
  assert.deepEqual(slopBox(40, 40, 48, {x: 2, y: 4}), {top: 4, bottom: 4, left: 2, right: 2});
  assert.deepEqual(slopBox(56, 40, 48, {y: 4}), {top: 4, bottom: 4, left: 0, right: 0});
  assert.equal(slopBox(48, 48), undefined);
});
