import test from 'node:test';
import assert from 'node:assert/strict';
import {countAnimated} from './motionProbe.ts';

const fakeAnimated = () => ({loop: () => 'loop', spring: () => 'spring', timing: () => 'timing', decay: () => 'decay'});

test('by default it counts loop, spring and timing, and still returns what they return', () => {
  const a = fakeAnimated();
  const probe = countAnimated(a, undefined, undefined);
  assert.equal(a.loop(), 'loop');
  a.spring(); a.timing(); a.timing(); a.decay();
  assert.deepEqual(probe.calls, {requestAnimationFrame: 0, loop: 1, spring: 1, timing: 2});
});

test('the name list is configurable, and restore puts the originals back', () => {
  const a = fakeAnimated();
  const original = a.decay;
  const probe = countAnimated(a, ['decay'], undefined);
  a.decay(); a.timing();
  assert.equal(probe.calls.decay, 1);
  assert.equal(probe.calls.timing, undefined);
  probe.restore();
  assert.equal(a.decay, original);
});

test('requestAnimationFrame requests are counted, so a hand-rolled frame loop shows up', () => {
  const host = {requestAnimationFrame: (cb) => { host.last = cb; return 1; }};
  const original = host.requestAnimationFrame;
  const probe = countAnimated(fakeAnimated(), [], host);
  const tick = () => host.requestAnimationFrame(tick);
  tick();
  host.last();
  host.last();
  assert.equal(probe.calls.requestAnimationFrame, 3);
  probe.restore();
  assert.equal(host.requestAnimationFrame, original);
});
