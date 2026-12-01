// @ts-check
// ADR 0001: platform colour schemes are library-owned. Every foreground/background pair of every platform scheme
// must meet WCAG AA (4.5:1 for text, 3:1 for the outline of a control) in both modes at every contrast level.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../tokens/_hct.js';
import {platformSchemes, platformSlugs} from './platform-schemes.js';
import {resolveColors, loadVariantEngine} from './resolve.js';
import {SEMANTICS} from './semantic-roles.js';
import {catalogueSlugs} from './catalogue-node.js';

await loadVariantEngine();
const MODES = /** @type {const} */ (['light', 'dark']);
const LEVELS = ['standard', 'medium', 'high'];
const HEX = /^#[0-9a-f]{6}$/;

/** WCAG 2.x contrast ratio of two sRGB hexes (relative luminance, so AA means AA). */
function wcag(/** @type {string} */ a, /** @type {string} */ b) {
  const lum = (/** @type {string} */ hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['surface', 'surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest', 'background'];
const PAIRS = /** @type {[string, string][]} */ ([
  ['onPrimary', 'primary'], ['onSecondary', 'secondary'], ['onTertiary', 'tertiary'], ['onError', 'error'],
  ['onPrimaryContainer', 'primaryContainer'], ['onSecondaryContainer', 'secondaryContainer'],
  ['onTertiaryContainer', 'tertiaryContainer'], ['onErrorContainer', 'errorContainer'],
  ['onSurfaceVariant', 'surfaceVariant'], ['inverseOnSurface', 'inverseSurface'],
  ['onBackground', 'background'], ['inversePrimary', 'inverseSurface'],
  ...SURFACES.flatMap((s) => /** @type {[string, string][]} */ ([['onSurface', s], ['onSurfaceVariant', s],
    ['primary', s], ['secondary', s], ['tertiary', s], ['error', s]])),
  ...SEMANTICS.flatMap((s) => {
    const N = s[0].toUpperCase() + s.slice(1);
    return /** @type {[string, string][]} */ ([[`on${N}`, s], [`on${N}Container`, `${s}Container`], [s, 'surface']]);
  }),
]);
// The outline of a control is a graphical object: WCAG 1.4.11 asks 3:1 against the surface it sits on.
const NON_TEXT = /** @type {[string, string][]} */ ([['outline', 'surface'], ['outline', 'surfaceContainerLowest']]);

test('platform schemes: at least iOS, Android and Windows, each {light, dark} of #rrggbb', () => {
  for (const slug of ['ios', 'android', 'windows']) assert.ok(platformSlugs.includes(slug), `missing ${slug}`);
  for (const slug of platformSlugs) {
    for (const mode of MODES) {
      const roles = platformSchemes[slug][mode];
      assert.ok(roles, `${slug} lacks ${mode}`);
      for (const [role, value] of Object.entries(roles)) assert.match(value, HEX, `${slug}/${mode}/${role}`);
      for (const role of ['primary', 'onPrimary', 'surface', 'onSurface', 'background', 'onBackground', 'outline', 'scrim', 'shadow']) {
        assert.ok(role in roles, `${slug}/${mode} lacks ${role}`);
      }
    }
  }
});

test('platform schemes do not shadow a catalogue slug, so the golden catalogue digests stay valid', () => {
  const taken = new Set(catalogueSlugs());
  for (const slug of platformSlugs) assert.ok(!taken.has(slug), `${slug} collides with the catalogue`);
});

test('platform schemes: every foreground/background pair meets AA, both modes, every contrast level', () => {
  for (const slug of platformSlugs) {
    for (const mode of MODES) {
      for (const level of LEVELS) {
        const c = resolveColors({base: platformSchemes[slug][mode], mode, level});
        for (const [fg, bg] of PAIRS) {
          assert.ok(c[fg] && c[bg], `${slug} ${mode} ${level}: ${fg} or ${bg} missing`);
          const r = wcag(c[fg], c[bg]);
          assert.ok(r >= 4.5, `${slug} ${mode} ${level}: ${fg} on ${bg} is ${r.toFixed(2)}, needs 4.5`);
        }
        for (const [fg, bg] of NON_TEXT) {
          const r = wcag(c[fg], c[bg]);
          assert.ok(r >= 3, `${slug} ${mode} ${level}: ${fg} on ${bg} is ${r.toFixed(2)}, needs 3`);
        }
      }
    }
  }
});

test('high contrast is derived at runtime: text on surface never gets weaker than standard', () => {
  for (const slug of platformSlugs) {
    for (const mode of MODES) {
      const std = resolveColors({base: platformSchemes[slug][mode], mode, level: 'standard'});
      const high = resolveColors({base: platformSchemes[slug][mode], mode, level: 'high'});
      assert.ok(wcag(high.onSurfaceVariant, high.surface) >= wcag(std.onSurfaceVariant, std.surface) - 1e-9, `${slug} ${mode}`);
    }
  }
});
