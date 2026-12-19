// NeonCard disabled look (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {neonState} from './neon-skin.js';

test('an enabled card is fully opaque and glows', () => {
  assert.deepEqual(neonState({interactive: true, disabled: false}), {opacity: 1, shadowOpacity: 0.55});
  assert.deepEqual(neonState({interactive: false, disabled: false}), {opacity: 1, shadowOpacity: 0.55});
});

test('a disabled interactive card takes the M3 38% disabled opacity and drops its glow', () => {
  assert.deepEqual(neonState({interactive: true, disabled: true}), {opacity: 0.38, shadowOpacity: 0});
});

test('disabled has no effect on a static card, which ignores the prop', () => {
  assert.deepEqual(neonState({interactive: false, disabled: true}), {opacity: 1, shadowOpacity: 0.55});
});
