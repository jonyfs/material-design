import test from 'node:test';
import assert from 'node:assert/strict';
import {overlayDurations, overlayTravel} from './overlayDurations.js';
import {motion} from '../theme/tokens.js';

test('overlay durations come from the motion tokens, enter slower than exit', () => {
  const d = overlayDurations(motion);
  assert.equal(d.enter, motion.duration.medium2);
  assert.equal(d.exit, motion.duration.short4);
  assert.ok(d.enter > d.exit);
});

test('a hint (tooltip) is faster than a surface', () => {
  const h = overlayDurations(motion, 'hint');
  assert.equal(h.enter, motion.duration.short3);
  assert.equal(h.exit, motion.duration.short2);
});

test('the durations are the ones of the theme it is given, not the static tokens', () => {
  const slow = {...motion, duration: {...motion.duration, medium2: 900, short4: 700}};
  assert.deepEqual(overlayDurations(slow), {enter: 900, exit: 700});
});

test('reduced motion keeps the fade: a theme that reports it gets the same durations', () => {
  assert.deepEqual(overlayDurations({...motion, reduced: true}), overlayDurations(motion));
  assert.deepEqual(overlayDurations({...motion, reduced: true}, 'hint'), overlayDurations(motion, 'hint'));
});

test('reduced motion drops the travel, in either direction', () => {
  assert.equal(overlayTravel(48, true), 0);
  assert.equal(overlayTravel(-320, true), 0);
  assert.equal(overlayTravel(48, false), 48);
  assert.equal(overlayTravel(-320, false), -320);
});
