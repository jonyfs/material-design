import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogueSlugs, loadScheme, loadBaseline} from '../../theme/catalogue-node.js';
import {resolveColors, BASELINE_SEED, loadVariantEngine} from '../../theme/resolve.js';
import {themeMeta} from '../../theme/themes.js';
import {colorRoleGroups} from '../../theme/foundations.js';
import {palette} from '../../theme/tokens.js';
import {contrastRatio} from '../stateLayer-core.js';
import {inverseAccent, inverseColors} from './inverseTheme.js';

await loadVariantEngine();
/* `reduced` is left out: it is the reader asking for less contrast than AA. */
async function* everyScheme(levels = ['standard', 'medium', 'high']) {
  for (const slug of ['baseline', ...catalogueSlugs()]) {
    const scheme = slug === 'baseline' ? await loadBaseline() : await loadScheme(slug);
    for (const mode of ['light', 'dark']) for (const level of levels) {
      yield [`${slug} ${mode} ${level}`, resolveColors({base: scheme[mode], mode, level, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : themeMeta[slug]?.seed})];
    }
  }
}

test('every role a component can read answers from the inverse surface: text on any of them reaches 4.5:1', async () => {
  const low = [];
  let seen = 0;
  for await (const [where, colors] of everyScheme()) {
    seen += 1;
    const on = inverseColors(colors);
    assert.deepEqual(Object.keys(on), Object.keys(colors));
    for (const [fg, bg] of colorRoleGroups(on).flatMap((g) => g.pairs)) {
      const r = contrastRatio(on[fg], on[bg]);
      if (r < 4.5) low.push(`${where} ${fg} on ${bg}: ${r.toFixed(2)}`);
    }
    for (const role of ['primary', 'error', 'outline', 'outlineVariant']) if (contrastRatio(on[role], on.surface) < 4.5) low.push(`${where} ${role}`);
    /* Skeletons, tracks and rails are drawn in it, straight on the surface. */
    if (on.surfaceContainerHighest === on.surface) low.push(`${where} a track is lost on the surface`);
    if (contrastRatio(on.primary, on.surfaceContainerHighest) < 4.5) low.push(`${where} the label of a focused field`);
    /* A selected part is a container on a track: the two have to differ. */
    if (contrastRatio(on.primaryContainer, on.surfaceContainerHighest) < 1.1) low.push(`${where} a selected part`);
    if (contrastRatio(on.primary, on.secondaryContainer) < 3) low.push(`${where} progress on its track`);
  }
  assert.ok(seen > 600);
  assert.deepEqual(low.slice(0, 10), [], `${low.length} pairs`);
});

test('the accent is the theme role wherever small text can be read in it, and only nudged elsewhere', async () => {
  assert.equal(inverseAccent(palette.light), palette.light.inversePrimary);
  let kept = 0, moved = 0;
  for await (const [, colors] of everyScheme(['standard'])) (inverseAccent(colors) === colors.inversePrimary ? kept += 1 : moved += 1);
  assert.ok(moved > 0 && moved < kept, `${moved} moved, ${kept} kept`);
});

test('the inverse surface, its text, the shadow and the scrim keep their values, and the inverse accent is the readable one', () => {
  const on = inverseColors(palette.dark);
  for (const role of ['inverseSurface', 'inverseOnSurface', 'shadow', 'scrim']) assert.equal(on[role], palette.dark[role]);
  assert.equal(on.inversePrimary, on.primary);
});
