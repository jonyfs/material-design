// LinearProgress, reduced-motion indeterminate form: a centred segment of `primary` that fades down to REDUCED_PULSE_FLOOR
// over the track (`secondaryContainer`). WCAG 1.4.11 asks 3:1 for a graphical object against what it sits on,
// so the blended segment, at its faintest, must reach 3:1 against the track in every shipped scheme, light and dark.
import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogueSlugs, loadScheme, loadBaseline} from '../../theme/catalogue-node.js';
import {resolveColors, BASELINE_SEED, loadVariantEngine} from '../../theme/resolve.js';
import {themeMeta} from '../../theme/themes.js';
import {REDUCED_PULSE_FLOOR} from './linearProgressTokens.js';

await loadVariantEngine();
/** @type {Record<string, {seed: string}>} */
const META = themeMeta;

const channel = (/** @type {number} */ v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const rgb = (/** @type {string} */ hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (/** @type {number[]} */ c) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const wcag = (/** @type {number[]} */ a, /** @type {number[]} */ b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const over = (/** @type {string} */ fg, /** @type {string} */ bg, /** @type {number} */ alpha) => {
  const f = rgb(fg), b = rgb(bg);
  return f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)));
};

async function* schemes() {
  yield ['baseline', await loadBaseline()];
  for (const slug of catalogueSlugs()) yield [slug, await loadScheme(slug)];
}

test('the reduced indeterminate segment is at least 3:1 against its track in every scheme, light and dark', async () => {
  let worst = Infinity;
  let where = '';
  for await (const [slug, scheme] of schemes()) {
    for (const mode of /** @type {const} */ (['light', 'dark'])) {
      const colors = resolveColors({base: scheme[mode], mode, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : META[slug]?.seed});
      const segment = over(colors.primary, colors.secondaryContainer, REDUCED_PULSE_FLOOR);
      const r = wcag(segment, rgb(colors.secondaryContainer));
      if (r < worst) { worst = r; where = `${slug} ${mode}`; }
    }
  }
  assert.ok(worst >= 3, `lowest segment-to-track ratio is ${worst.toFixed(2)} (${where}), needs 3`);
  console.log(`lowest reduced-segment ratio ${worst.toFixed(2)} (${where}) at opacity ${REDUCED_PULSE_FLOOR}`);
});
