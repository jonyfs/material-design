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

import {resolveMinTarget, touchTargetInset} from './targetSlop.ts';

test('resolveMinTarget: an explicit override wins, then the context, then the system text size', () => {
  assert.equal(resolveMinTarget(60, 2, 1), 60);
  assert.equal(resolveMinTarget(undefined, 1.5, 2), 72);
  assert.equal(resolveMinTarget(undefined, undefined, 2), 96);
  assert.equal(resolveMinTarget(undefined, undefined, undefined), 48);
});
test('resolveMinTarget clamps the context and system scale to 1..2', () => {
  assert.equal(resolveMinTarget(undefined, 5, 1), 96);
  assert.equal(resolveMinTarget(undefined, 0.5, 2), 48);
  assert.equal(resolveMinTarget(undefined, undefined, 3), 96);
});
test('slopBox at the resolved minimum: a 52x32 track reaches 96dp tall at 2x text, 48 at 1x', () => {
  for (const [fs, want] of [[1, 48], [1.5, 72], [2, 96]]) {
    const s = slopBox(52, 32, resolveMinTarget(undefined, fs, 1));
    assert.ok(targetHeight(32, s) >= want, `fontScale ${fs}`);
  }
});

test('touchTargetInset measures from the outer edge: a bordered control adds its border to each side', () => {
  const slop = {top: 8, bottom: 8, left: 0, right: 0};
  assert.deepEqual(touchTargetInset(slop, 0), {top: -8, bottom: -8, left: 0, right: 0});
  assert.deepEqual(touchTargetInset(slop, 2), {top: -10, bottom: -10, left: -2, right: -2});
  assert.deepEqual(touchTargetInset(slop), {top: -8, bottom: -8, left: 0, right: 0});
});

import {scaleCap} from './targetSlop.ts';

test('scaleCap grows a per-side cap in step with the minimum, so the capped target still reaches it', () => {
  assert.equal(scaleCap(8, 32, 48), 8);
  assert.equal(scaleCap(8, 32, 96), 32);
  assert.equal(scaleCap(12, 24, 96), 36);
  assert.equal(scaleCap(8, 48, 96), 8);
  const min = 96;
  assert.ok(targetHeight(32, slopBox(52, 32, min, {y: scaleCap(8, 32, min)})) >= min);
});

import {capSlop, swatchSlop} from './targetSlop.ts';

test('capSlop limits each side on its own and leaves the rest alone', () => {
  const s = slopFor(40, 96);
  assert.deepEqual(capSlop(s, {top: 6}), {top: 6, bottom: 28, left: 0, right: 0});
  assert.deepEqual(capSlop(s, {top: 6, bottom: 2}), {top: 6, bottom: 2, left: 0, right: 0});
  assert.deepEqual(capSlop(s, {}), s);
  assert.equal(capSlop(undefined, {top: 6}), undefined);
});
test('a Button capped to 6dp above leaves the 8dp gap to a time box room for the box\'s own 2dp', () => {
  const button = capSlop(slopFor(40, 96), {top: 6});
  assert.ok(button.top + 2 <= 8, 'the two reaches meet without overlapping');
});

test('swatchSlop (device hitSlop): a 36dp swatch (44dp ring) gets 2dp at 1x text, then the 3dp cap the 6dp gap allows', () => {
  const three = {top: 3, bottom: 3, left: 3, right: 3};
  assert.deepEqual(swatchSlop(36, 48), {top: 2, bottom: 2, left: 2, right: 2});
  assert.deepEqual(swatchSlop(36, 72), three);
  assert.deepEqual(swatchSlop(36, 96), three);
});
test('swatchSlop gives a smaller swatch what it needs up to the cap, and none to a ring already 48dp', () => {
  assert.equal(swatchSlop(40, 48), undefined);
  assert.equal(swatchSlop(44, 48), undefined);
  assert.deepEqual(swatchSlop(40, 96), {top: 3, bottom: 3, left: 3, right: 3});
  assert.deepEqual(swatchSlop(24, 48), {top: 3, bottom: 3, left: 3, right: 3});
});
