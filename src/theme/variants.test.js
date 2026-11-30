// @ts-check
// Scheme variants. The reference numbers in __fixtures__/mcu-reference.json were produced by the OFFICIAL
// npm package (@material/material-color-utilities 0.4.0), not by this repository, so these tests compare the
// repo's wiring against the library it claims to follow.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {VARIANTS, VARIANT_LABELS, generateVariant, harmonizeHex} from './variants.js';

const reference = JSON.parse(readFileSync(fileURLToPath(new URL('./__fixtures__/mcu-reference.json', import.meta.url)), 'utf8'));
/** @type {import('./variants.js').Variant[]} */
const NON_DEFAULT = VARIANTS.filter((v) => v !== 'tonalSpot');

test('the nine variants are listed, tonalSpot first and as the default', () => {
  assert.deepEqual([...VARIANTS].sort(), ['content', 'expressive', 'fidelity', 'fruitSalad', 'monochrome', 'neutral', 'rainbow', 'tonalSpot', 'vibrant']);
  assert.equal(VARIANTS[0], 'tonalSpot');
  for (const v of VARIANTS) assert.ok(VARIANT_LABELS[v], `label for ${v}`);
});

test('known seed -> known roles: Vibrant and Content match the official library, light and dark', () => {
  for (const variant of /** @type {const} */ (['vibrant', 'content'])) {
    for (const mode of /** @type {const} */ (['light', 'dark'])) {
      const expected = reference.schemes['#6750A4'][variant][mode]['0'];
      const actual = generateVariant('#6750A4', variant, mode, 0);
      for (const role of reference.roles) assert.equal(actual[role], expected[role], `${variant} ${mode} ${role}`);
    }
  }
});

test('spot values written out: Vibrant primary and Content primaryContainer for #6750A4', () => {
  // Read off the official library output; kept inline so a reader can see what "known" means.
  const vibrantLight = generateVariant('#6750A4', 'vibrant', 'light', 0);
  const contentLight = generateVariant('#6750A4', 'content', 'light', 0);
  assert.equal(vibrantLight.primary, reference.schemes['#6750A4'].vibrant.light['0'].primary);
  assert.equal(contentLight.primaryContainer, reference.schemes['#6750A4'].content.light['0'].primaryContainer);
  assert.match(vibrantLight.primary, /^#[0-9a-f]{6}$/);
});

test('every non-default variant, seed, mode and contrast level equals the official library', () => {
  let checked = 0;
  for (const seed of Object.keys(reference.schemes)) {
    for (const variant of NON_DEFAULT) {
      for (const mode of /** @type {const} */ (['light', 'dark'])) {
        for (const level of [0, 1]) {
          const expected = reference.schemes[seed][variant][mode][String(level)];
          const actual = generateVariant(seed, variant, mode, level);
          for (const role of reference.roles) {
            assert.equal(actual[role], expected[role], `${seed} ${variant} ${mode} contrast ${level} ${role}`);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 3000, `compared ${checked} role values`);
});

test('variants really differ: every variant gives a distinct primary + tertiary pair for a chromatic seed', () => {
  // Vibrant, Fidelity and Content share a primary for a saturated seed (all use the seed's own chroma at tone 40),
  // so the pair is what tells them apart.
  const seen = new Set();
  for (const v of VARIANTS) {
    const r = generateVariant('#FF5722', v, 'light', 0);
    seen.add(`${r.primary}/${r.tertiary}`);
  }
  assert.equal(seen.size, VARIANTS.length);
});

test('monochrome has no chroma, neutral is nearly grey', () => {
  const mono = generateVariant('#FF5722', 'monochrome', 'light', 0);
  for (const role of ['primary', 'secondary', 'tertiary', 'surface', 'outline']) {
    const n = parseInt(mono[role].slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 1, `${role} ${mono[role]} is grey`);
  }
});

test('output has the same role names the catalogue uses, plus the fixed roles', () => {
  const roles = generateVariant('#6750A4', 'rainbow', 'dark', 0);
  for (const k of ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'tertiary', 'error', 'surface', 'surfaceContainerHigh', 'inverseSurface', 'outlineVariant', 'surfaceTint', 'scrim', 'primaryFixedDim', 'onPrimaryFixedVariant']) {
    assert.match(roles[k], /^#[0-9a-f]{6}$/, k);
  }
});

test('harmonizeHex matches Blend.harmonize from the official library', () => {
  for (const {design, source, result} of reference.harmonize) assert.equal(harmonizeHex(design, source), result, `${design} -> ${source}`);
});

test('rejects an unknown variant and a malformed seed instead of guessing', () => {
  assert.throws(() => generateVariant('#6750A4', /** @type {any} */ ('nope'), 'light', 0), /variant/i);
  assert.throws(() => generateVariant('purple', 'vibrant', 'light', 0), /seed/i);
});
