import test from 'node:test';
import assert from 'node:assert/strict';
import {overlayDurations} from './overlayDurations.js';
import {motion} from '../theme/tokens.js';

test('overlay durations come from the motion tokens, enter slower than exit', () => {
  const d = overlayDurations(false);
  assert.equal(d.enter, motion.duration.medium2);
  assert.equal(d.exit, motion.duration.short4);
  assert.ok(d.enter > d.exit);
});

test('a hint (tooltip) is faster than a surface', () => {
  const h = overlayDurations(false, 'hint');
  assert.equal(h.enter, motion.duration.short3);
  assert.equal(h.exit, motion.duration.short2);
});

test('reduced motion removes every duration', () => {
  assert.deepEqual(overlayDurations(true), {enter: 0, exit: 0});
  assert.deepEqual(overlayDurations(true, 'hint'), {enter: 0, exit: 0});
});
