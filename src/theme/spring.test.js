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

// ---- input validation (a bad token must fail loudly, not become NaN inside Animated.spring) ----
const good = {damping: 0.5, stiffness: 400, mass: 1};

test('toRNSpring rejects a missing argument', () => {
  assert.throws(() => toRNSpring(), /toRNSpring/);
  assert.throws(() => toRNSpring(null), /toRNSpring/);
  assert.throws(() => toRNSpring('spring'), /toRNSpring/);
});

test('toRNSpring rejects a damping ratio that is missing, non-finite or negative', () => {
  for (const damping of [undefined, null, NaN, Infinity, -Infinity, -0.1, '0.5']) {
    assert.throws(() => toRNSpring({...good, damping}), /damping/, String(damping));
  }
});

test('toRNSpring rejects a stiffness that is missing, non-finite or not positive', () => {
  for (const stiffness of [undefined, null, NaN, Infinity, 0, -5, '400']) {
    assert.throws(() => toRNSpring({...good, stiffness}), /stiffness/, String(stiffness));
  }
});

test('toRNSpring rejects a mass that is null, non-finite or not positive; undefined means 1', () => {
  for (const mass of [null, NaN, Infinity, 0, -1, '1']) {
    assert.throws(() => toRNSpring({...good, mass}), /mass/, String(mass));
  }
  assert.equal(toRNSpring({damping: 0.5, stiffness: 400}).mass, 1);
});

test('toRNSpring returns finite numbers for every shipped token (positive control)', () => {
  for (const s of Object.values(motion.spring)) {
    for (const v of Object.values(toRNSpring(s))) assert.ok(Number.isFinite(v));
  }
});

test('effects springs are critically damped (never oscillate)', () => {
  for (const k of ['expressiveFastEffects', 'standardDefaultEffects']) {
    const xs = sample(toRNSpring(motion.spring[k]));
    assert.ok(Math.max(...xs) <= 1 + 1e-9, k);
  }
});
