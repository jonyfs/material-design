import test from 'node:test';
import assert from 'node:assert/strict';
import {motion} from './tokens.js';
import {toRNSpring, dampingRatio, stepResponse} from './spring.js';

// Mirrors react-native's JS spring (SpringAnimation): damping is the coefficient c, not a ratio.
const rnStep = ({damping, stiffness, mass}, t) => stepResponse({c: damping, k: stiffness, m: mass}, t);

const sample = (cfg) => Array.from({length: 200}, (_, i) => rnStep(cfg, i * 0.005));

test('the OLD wiring (ratio passed as RN damping) oscillates: negative control', () => {
  const old = motion.spring.expressiveFastSpatial; // {damping: 0.6, ...} spread straight into Animated.spring
  const xs = sample(old);
  assert.ok(Math.max(...xs) > 1.5, 'overshoots far past target');
  assert.ok(dampingRatio(old.damping, old.stiffness, old.mass) < 0.05);
});

test('toRNSpring keeps the authored damping ratio', () => {
  for (const [name, s] of Object.entries(motion.spring)) {
    const rn = toRNSpring(s);
    assert.ok(Math.abs(dampingRatio(rn.damping, rn.stiffness, rn.mass) - s.damping) < 1e-9, name);
  }
});

test('standardFastSpatial (the toggle spring): one monotonic move, no bounce, settles <= 300 ms', () => {
  const cfg = toRNSpring(motion.spring.standardFastSpatial);
  const xs = sample(cfg);
  assert.ok(Math.max(...xs) <= 1.005, 'overshoot under 0.5 percent of travel');
  const peak = xs.indexOf(Math.max(...xs));
  for (let i = 1; i <= peak; i++) assert.ok(xs[i] >= xs[i - 1] - 1e-9, 'non-decreasing up to the peak');
  for (let i = peak + 1; i < xs.length; i++) assert.ok(xs[i] <= xs[i - 1] + 1e-4, 'after the peak it only relaxes, one hump at most');
  const settle = xs.findIndex((_, i) => xs.slice(i).every((x) => Math.abs(x - 1) < 0.005)) * 5;
  assert.ok(settle <= 300, `settles in ${settle} ms`);
  assert.ok(Math.abs(xs.at(-1) - 1) < 1e-3, 'ends at the target');
});

test('effects springs are critically damped (never oscillate)', () => {
  for (const k of ['expressiveFastEffects', 'standardDefaultEffects']) {
    const xs = sample(toRNSpring(motion.spring[k]));
    assert.ok(Math.max(...xs) <= 1 + 1e-9, k);
  }
});
