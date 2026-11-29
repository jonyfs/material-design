// @ts-check
// The render path must never throw, and the engine must be pay-per-use.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadScheme, digest} from './catalogue-node.js';
import {resolveColors, needsEngine, isEngineReady, loadVariantEngine, registerVariantEngine} from './resolve.js';
import {SEMANTIC_ROLES} from './semantic-role-names.js';
import {resetWarnings} from './seed.js';

const IGNORE = new Set(SEMANTIC_ROLES);
const iris = await loadScheme('iris');
const SEED = '#6750a4';

test('before the engine loads, the default path is complete and needs no engine', () => {
  assert.equal(isEngineReady(), false);
  const input = {base: iris.light, mode: /** @type {const} */ ('light'), catalogueSeed: SEED};
  assert.equal(needsEngine(input), false);
  const c = resolveColors(input);
  for (const k of SEMANTIC_ROLES) assert.match(c[k], /^#[0-9a-f]{6}$/);
});

test('a non-default variant before the engine is ready returns the default scheme, and asks for the engine', () => {
  const input = {base: iris.light, mode: /** @type {const} */ ('light'), catalogueSeed: SEED, variant: 'vibrant'};
  assert.equal(needsEngine(input), true);
  assert.equal(digest(resolveColors(input), IGNORE), digest(iris.light, IGNORE));
});

test('a scheme without status roles needs the engine for them, and works without it', () => {
  const {primary, onPrimary, surface} = iris.light;
  const input = {base: {primary, onPrimary, surface}, mode: /** @type {const} */ ('light')};
  assert.equal(needsEngine(input), true);
  assert.deepEqual(resolveColors(input), {primary, onPrimary, surface});
});

test('every bad variant or seed falls back to the default scheme without throwing, warning once per value', async (t) => {
  await loadVariantEngine();
  assert.equal(isEngineReady(), true);
  resetWarnings();
  const calls = /** @type {string[]} */ ([]);
  t.mock.method(console, 'warn', (/** @type {string} */ m) => calls.push(m));
  const want = digest(iris.light, IGNORE);
  const base = {base: iris.light, mode: /** @type {const} */ ('light'), catalogueSeed: SEED};
  const badVariants = ['nope', 'Vibrant', 42, {}, ['vibrant']];
  for (const variant of badVariants) assert.equal(digest(resolveColors({...base, variant, seed: '#ff5722'}), IGNORE), want, `variant ${JSON.stringify(variant)}`);
  const badSeeds = ['red', '', ' ', '#12', '#12345', '#gggggg', 7, {}, [], true];
  for (const seed of badSeeds) {
    assert.equal(digest(resolveColors({...base, variant: 'vibrant', seed}), IGNORE), want, `seed ${JSON.stringify(seed)}`);
    assert.equal(digest(resolveColors({...base, level: 'high', variant: 'vibrant', seed}), IGNORE).length, 16);
  }
  const distinct = new Set(calls);
  assert.equal(distinct.size, calls.length, 'each distinct warning is shown once');
  assert.ok(calls.length >= 8, `warned ${calls.length}`);
});

test('null, undefined and empty variant/seed mean "not given" and do not warn', (t) => {
  resetWarnings();
  const calls = /** @type {string[]} */ ([]);
  t.mock.method(console, 'warn', (/** @type {string} */ m) => calls.push(m));
  const base = {base: iris.light, mode: /** @type {const} */ ('light'), catalogueSeed: SEED};
  for (const [variant, seed] of /** @type {[unknown, unknown][]} */ ([[undefined, undefined], [null, null], ['', undefined], ['tonalSpot', null]])) {
    assert.equal(digest(resolveColors({...base, variant, seed}), IGNORE), digest(iris.light, IGNORE));
  }
  assert.deepEqual(calls, []);
});

test('lenient seeds work: #rgb, no #, upper case, 8-digit alpha is dropped', () => {
  const ref = resolveColors({base: iris.light, mode: 'light', variant: 'vibrant', seed: '#ffaa00'});
  for (const seed of ['#fa0', 'FFAA00', '#FFAA00', '#ffaa00cc', ' #ffaa00 ']) {
    assert.deepEqual(resolveColors({base: iris.light, mode: 'light', variant: 'vibrant', seed}), ref, seed);
  }
  assert.notEqual(ref.primary, iris.light.primary);
});

test('an engine that throws is contained', (t) => {
  resetWarnings();
  t.mock.method(console, 'warn', () => {});
  registerVariantEngine({generateVariant: () => { throw new Error('boom'); }, semanticRoles: () => { throw new Error('boom'); }});
  assert.doesNotThrow(() => resolveColors({base: iris.light, mode: 'light', variant: 'vibrant', seed: '#ffaa00'}));
  assert.equal(digest(resolveColors({base: iris.light, mode: 'light', variant: 'vibrant', seed: '#ffaa00'}), IGNORE), digest(iris.light, IGNORE));
});
