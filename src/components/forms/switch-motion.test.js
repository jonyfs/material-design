import test from 'node:test';
import assert from 'node:assert/strict';
import {driveProgress, thumbSizeAt} from './switch-motion.js';

/** An Animated stand-in that records what was asked of it. Unlike react-native-web under vitest it is NOT instant. */
const fake = () => {
  const calls = [];
  const value = {
    stopAnimation: () => calls.push('stop'),
    setValue: (v) => calls.push(`set:${v}`),
  };
  const Animated = {spring: (v, cfg) => (calls.push(`spring:${cfg.toValue}`), {start: () => calls.push('start')})};
  return {calls, value, Animated};
};
const SPRING = {damping: 1, stiffness: 1, mass: 1};

test('reduced motion sets the value directly and never touches the spring', () => {
  const {calls, value, Animated} = fake();
  driveProgress(Animated, value, 1, true, SPRING);
  assert.deepEqual(calls, ['stop', 'set:1']);
});

test('negative control: with motion allowed the same call goes through the spring', () => {
  const {calls, value, Animated} = fake();
  driveProgress(Animated, value, 1, false, SPRING);
  assert.deepEqual(calls, ['spring:1', 'start']);
});

test('the pressed thumb is 28dp from off and from on (M3), 16 and 24 at rest', () => {
  assert.equal(thumbSizeAt(0, 0), 16);
  assert.equal(thumbSizeAt(1, 0), 24);
  assert.equal(thumbSizeAt(0, 1), 28);
  assert.equal(thumbSizeAt(1, 1), 28);
  assert.equal(thumbSizeAt(0, 0.5), 22);
});
