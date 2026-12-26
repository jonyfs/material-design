import test from 'node:test';
import assert from 'node:assert/strict';
import {motion, palette} from '../theme/tokens.js';
import {colorRoleGroups, contrastVerdict, formatRatio, isolate, settleTime, springCurve, tokenLabel, unpairedRoles} from './foundations.js';

const pairsOf = (colors) => colorRoleGroups(colors).flatMap((g) => g.pairs);

test('every colour role of the theme is shown, in a pair or in the unpaired list', () => {
  for (const colors of [palette.light, palette.dark]) {
    const shown = new Set([...pairsOf(colors).flat(), ...unpairedRoles(colors)]);
    assert.deepEqual(Object.keys(colors).filter((r) => !shown.has(r)), []);
  }
});

test('pairs name real roles, are unique, and only roles that carry no content stay unpaired', () => {
  const pairs = pairsOf(palette.light);
  assert.ok(pairs.every(([fg, bg]) => palette.light[fg] && palette.light[bg]));
  assert.equal(new Set(pairs.map(String)).size, pairs.length);
  assert.deepEqual(unpairedRoles(palette.light).sort(), ['scrim', 'shadow', 'surfaceTint']);
});

test('surfaces, fixed and status roles are paired the way M3 pairs them', () => {
  const pairs = new Set(pairsOf(palette.light).map(([fg, bg]) => `${fg}/${bg}`));
  for (const p of ['onPrimary/primary', 'onSurface/surfaceContainerHigh', 'onSurfaceVariant/surfaceVariant', 'onBackground/background',
    'onPrimaryFixed/primaryFixedDim', 'onTertiaryFixedVariant/tertiaryFixed', 'onWarningContainer/warningContainer', 'inversePrimary/inverseSurface']) {
    assert.ok(pairs.has(p), p);
  }
});

test('a scheme without some roles shows no pair for them', () => {
  assert.deepEqual(pairsOf({primary: '#000000', onPrimary: '#ffffff'}), [['onPrimary', 'primary']]);
});

test('a ratio just under a threshold is never rounded up to it', () => {
  assert.equal(formatRatio(4.499), '4.4:1');
  assert.equal(formatRatio(4.5), '4.5:1');
  assert.equal(formatRatio(21), '21.0:1');
  assert.deepEqual([7, 6.99, 4.5, 4.49, 3, 2.99].map(contrastVerdict),
    ['AAA text', 'AA text', 'AA text', 'Large text and graphics', 'Large text and graphics', 'Decoration only']);
});

test('spring curves run from 0 to the target with the authored damping ratio', () => {
  for (const [name, token] of Object.entries(motion.spring)) {
    const ms = settleTime(token);
    const curve = springCurve(token, ms);
    const peak = Math.max(...curve.map((p) => p.value));
    assert.equal(curve[0].value, 0, name);
    assert.equal(curve.at(-1).ms, ms, name);
    assert.ok(Math.abs(curve.at(-1).value - 1) <= 0.0101, name);
    // Closed form for the overshoot of an underdamped second-order system.
    const z = token.damping;
    const expected = z < 1 ? 1 + Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : 1;
    assert.ok(Math.abs(peak - expected) < 0.012, `${name}: peak ${peak}, expected ${expected}`);
  }
});

test('settleTime is the last time the value leaves the 1 percent band, not the first crossing', () => {
  const token = motion.spring.expressiveFastSpatial;
  const ms = settleTime(token);
  const later = springCurve(token, ms * 3, 600).filter((p) => p.ms >= ms);
  assert.ok(later.every((p) => Math.abs(p.value - 1) <= 0.0101));
  const before = springCurve(token, ms, 400).filter((p) => p.ms >= ms - 5 && p.ms < ms - 1);
  assert.ok(before.some((p) => Math.abs(p.value - 1) > 0.01));
});

test('labels', () => {
  assert.equal(tokenLabel('expressiveFastSpatial'), 'Expressive fast spatial');
  assert.equal(tokenLabel('level3'), 'Level 3');
  assert.equal(isolate('#fef7ff'), '\u2066#fef7ff\u2069');
});
