import test from 'node:test';
import assert from 'node:assert/strict';
import {ELASTIC_SPRING, ELASTIC_TOKEN} from './elastic-value.js';
import {dampingRatio, stepResponse} from '../../theme/spring.js';

// react-native's JS spring reads `damping` as the coefficient c.
const rn = ({damping, stiffness, mass}, t) => stepResponse({c: damping, k: stiffness, m: mass}, t);
const sample = (cfg, ms = 3000) => Array.from({length: ms}, (_, i) => rn(cfg, i / 1000));
/** First millisecond after which the response stays within 2 percent of the target. */
const settle = (xs) => xs.findLastIndex((x) => Math.abs(x - 1) > 0.02) + 1;
/** Times the response crosses the target before it settles within 2 percent. */
const crossings = (xs) => {
  const seen = xs.slice(0, settle(xs) + 1);
  return seen.slice(1).filter((x, i) => (x - 1) * (seen[i] - 1) < 0).length;
};

test('ElasticPress token is the documented ratio 0.34 at stiffness 700', () => {
  assert.deepEqual(ELASTIC_TOKEN, {damping: 0.34, stiffness: 700, mass: 1});
});

test('ElasticPress hands React Native a coefficient whose real ratio is 0.34, not about 0.006', () => {
  const r = dampingRatio(ELASTIC_SPRING.damping, ELASTIC_SPRING.stiffness, ELASTIC_SPRING.mass);
  assert.ok(Math.abs(r - 0.34) < 1e-9, `ratio ${r}`);
});

test('the converted spring is visibly elastic yet settles: 25 to 40 percent overshoot, 2 to 5 crossings, settled under 1 s', () => {
  const xs = sample(ELASTIC_SPRING);
  const peak = Math.max(...xs) - 1;
  assert.ok(peak > 0.25 && peak < 0.4, `overshoot ${peak}`);
  const n = crossings(xs);
  assert.ok(n >= 2 && n <= 5, `crossings ${n}`);
  assert.ok(settle(xs) < 1000, `settles in ${settle(xs)} ms`);
});

test('negative control: the OLD wiring (ratio read as coefficient) rings for seconds', () => {
  const old = sample({...ELASTIC_TOKEN});
  assert.ok(dampingRatio(0.34, 700, 1) < 0.01);
  assert.ok(crossings(old) > 20, `crossings ${crossings(old)}`);
  assert.ok(settle(old) > 2500, `settles in ${settle(old)} ms`);
});
