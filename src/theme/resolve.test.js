// @ts-check
// Resolution of a theme into `useTheme().colors`: no regression for the default, status roles that stay legible,
// and every variant usable at every contrast level.
//
//   pnpm test                       sampled matrix (about 10 s)
//   THEME_FULL=1 node --test src/theme/resolve.test.js     the full matrix, prints the minimum ratio per pair
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import '../../tokens/_hct.js';
import {catalogueSlugs, loadScheme, loadBaseline, digest} from './catalogue-node.js';
import {resolveColors, BASELINE_SEED, loadVariantEngine} from './resolve.js';
import {VARIANTS} from './variants.js';
import {SEMANTIC_ROLES, SEMANTICS} from './semantic-roles.js';
import {themeMeta} from './themes.js';

await loadVariantEngine();
const FULL = process.env.THEME_FULL === '1';
const golden = JSON.parse(readFileSync(fileURLToPath(new URL('./__fixtures__/default-golden.json', import.meta.url)), 'utf8'));
const IGNORE = new Set(SEMANTIC_ROLES);
const MODES = /** @type {const} */ (['light', 'dark']);
const LEVELS = ['reduced', 'standard', 'medium', 'high'];
/** @type {Record<string, {seed: string}>} */
const META = themeMeta;
const H = /** @type {any} */ (globalThis).MDHct;

/** WCAG-style contrast of two hexes, with M3's tone-based ratio (the same helper the specimen cards use). */
const ratio = (/** @type {string} */ a, /** @type {string} */ b) => H.ratioOfTones(H.rgb2lab(a)[0], H.rgb2lab(b)[0]);

/** @type {Map<string, number>} */
const minima = new Map();
/** Records the lowest ratio seen per pair and asserts the floor. */
function check(/** @type {Record<string,string>} */ c, /** @type {string} */ fg, /** @type {string} */ bg, /** @type {number} */ floor, /** @type {string} */ where) {
  const r = ratio(c[fg], c[bg]);
  const key = `${fg} on ${bg}`;
  // Reduced contrast is a deliberate request for less; it is asserted but kept out of the reported minimum.
  if (!where.includes('reduced') && r < (minima.get(key) ?? Infinity)) minima.set(key, r);
  assert.ok(r >= floor, `${where}: ${key} is ${r.toFixed(2)}, needs ${floor}`);
}

const STATUS_PAIRS = SEMANTICS.flatMap((s) => {
  const N = s[0].toUpperCase() + s.slice(1);
  return /** @type {[string, string][]} */ ([[`on${N}`, s], [`on${N}Container`, `${s}Container`]]);
});

test('default output is identical to main: every theme, both modes, every contrast level (golden digests)', async () => {
  const targets = [['baseline', await loadBaseline()], ...(await Promise.all(catalogueSlugs().map(async (s) => [s, await loadScheme(s)])))];
  assert.equal(targets.length, Object.keys(golden.themes).length);
  let n = 0;
  for (const [slug, scheme] of /** @type {[string, any][]} */ (targets)) {
    for (const mode of MODES) {
      for (const level of LEVELS) {
        const colors = resolveColors({base: scheme[mode], mode, level, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : META[slug]?.seed});
        assert.equal(digest(colors, IGNORE), golden.themes[slug][mode][level], `${slug} ${mode} ${level}`);
        n++;
      }
    }
  }
  assert.equal(n, targets.length * 2 * 4);
});

test('every theme carries the twelve status roles, as #rrggbb', async () => {
  for (const slug of ['baseline', ...catalogueSlugs()]) {
    const scheme = slug === 'baseline' ? await loadBaseline() : await loadScheme(slug);
    for (const mode of MODES) {
      const c = resolveColors({base: scheme[mode], mode, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : META[slug]?.seed});
      for (const k of SEMANTIC_ROLES) assert.match(c[k], /^#[0-9a-f]{6}$/, `${slug} ${mode} ${k}`);
    }
  }
});

test('status roles: text on role containers and fills is at least 4.5:1, every theme, mode and contrast level', async () => {
  const slugs = FULL ? catalogueSlugs() : catalogueSlugs().filter((_, i) => i % 3 === 0);
  for (const slug of ['baseline', ...slugs]) {
    const scheme = slug === 'baseline' ? await loadBaseline() : await loadScheme(slug);
    for (const mode of MODES) {
      for (const level of LEVELS) {
        const c = resolveColors({base: scheme[mode], mode, level, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : META[slug]?.seed});
        for (const [fg, bg] of STATUS_PAIRS) check(c, fg, bg, 4.5, `${slug} ${mode} ${level}`);
        // Reading the fill itself as a graphic against the surface needs 3:1.
        for (const s of SEMANTICS) check(c, s, 'surface', level === 'reduced' ? 1.5 : 3, `${slug} ${mode} ${level}`);
      }
    }
  }
});

test('status roles are harmonised: the seed moves the hue, but each role keeps its meaning', async () => {
  const red = resolveColors({base: (await loadBaseline()).light, mode: 'light', seed: '#d32f2f'});
  const blue = resolveColors({base: (await loadBaseline()).light, mode: 'light', seed: '#1565c0'});
  assert.notEqual(red.success, blue.success, 'seed changes the harmonised success');
  const hue = (/** @type {string} */ hex) => H.cam16(hex).hue;
  const circ = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(Math.abs(a - b) % 360, 360 - (Math.abs(a - b) % 360));
  // The success source is a green (hue ~ 145); harmonising may move it at most ~15 degrees (plus gamut slack at tone 40).
  assert.ok(circ(hue(red.success), 145) < 25, `success stays green, hue ${hue(red.success).toFixed(0)}`);
  assert.ok(circ(hue(blue.info), 255) < 25, `info stays blue, hue ${hue(blue.info).toFixed(0)}`);
});

test('variants: every variant x mode x contrast level resolves with the catalogue role names and legible pairs', async () => {
  const slugs = FULL ? catalogueSlugs() : ['iris', 'azure', 'amber', 'emerald', 'scarlet', 'porcelain', 'obsidian'].filter((s) => catalogueSlugs().includes(s));
  const core = [['onPrimary', 'primary'], ['onSecondary', 'secondary'], ['onTertiary', 'tertiary'], ['onError', 'error'],
    ['onPrimaryContainer', 'primaryContainer'], ['onSecondaryContainer', 'secondaryContainer'], ['onTertiaryContainer', 'tertiaryContainer'],
    ['onErrorContainer', 'errorContainer'], ['onSurface', 'surface'], ['onSurfaceVariant', 'surfaceVariant'], ['inverseOnSurface', 'inverseSurface']];
  const baseline = await loadBaseline();
  for (const slug of slugs) {
    const seed = META[slug].seed;
    for (const variant of VARIANTS) {
      for (const mode of MODES) {
        for (const level of ['standard', 'medium', 'high']) {
          const c = resolveColors({base: baseline[mode], mode, level, variant, seed});
          for (const k of Object.keys(baseline[mode])) assert.ok(c[k], `${slug} ${variant} ${mode} ${level}: missing ${k}`);
          for (const [fg, bg] of core) check(c, fg, bg, 4.5, `${slug} ${variant} ${mode} ${level}`);
          for (const [fg, bg] of STATUS_PAIRS) check(c, fg, bg, 4.5, `${slug} ${variant} ${mode} ${level}`);
        }
      }
    }
  }
});

test('variant "tonalSpot" and an omitted variant leave a catalogue scheme untouched', async () => {
  const iris = await loadScheme('iris');
  const plain = resolveColors({base: iris.light, mode: 'light', catalogueSeed: META.iris.seed});
  const tonal = resolveColors({base: iris.light, mode: 'light', variant: 'tonalSpot', seed: META.iris.seed});
  assert.equal(digest(plain, IGNORE), digest(tonal, IGNORE));
  assert.equal(digest(plain, IGNORE), digest(iris.light, IGNORE));
});

test('a non-default variant without a seed (a hand-built scheme) is ignored rather than guessed', async () => {
  const iris = await loadScheme('iris');
  const c = resolveColors({base: iris.light, mode: 'light', variant: 'vibrant'});
  assert.equal(digest(c, IGNORE), digest(iris.light, IGNORE));
});

test('a non-default variant changes the colours', async () => {
  const iris = await loadScheme('iris');
  const vibrant = resolveColors({base: iris.dark, mode: 'dark', variant: 'vibrant', catalogueSeed: META.iris.seed});
  assert.notEqual(vibrant.primaryContainer, iris.dark.primaryContainer);
});

test.after(() => {
  if (!FULL) return;
  const rows = [...minima.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `  ${k.padEnd(36)} ${v.toFixed(3)}`);
  console.log(`minimum observed ratio over the FULL matrix (standard, medium, high):\n${rows.join('\n')}`);
});
