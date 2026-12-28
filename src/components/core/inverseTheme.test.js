import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogueSlugs, loadScheme, loadBaseline} from '../../theme/catalogue-node.js';
import {resolveColors, BASELINE_SEED, loadVariantEngine} from '../../theme/resolve.js';
import {themeMeta} from '../../theme/themes.js';
import {colorRoleGroups} from '../../foundations/foundations.js';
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

/* What `Banner` draws, by tone: its container, its words and icon, and its actions, which are text buttons in `primary`. */
const BANNER = /** @type {const} */ ({
  info: ['surfaceContainerHigh', 'onSurface'], success: ['secondaryContainer', 'onSecondaryContainer'],
  warning: ['tertiaryContainer', 'onTertiaryContainer'], error: ['errorContainer', 'onErrorContainer'],
});

test('the words and the buttons of a Banner inside reach 4.5:1 in every tone', async () => {
  const low = [];
  for await (const [where, colors] of everyScheme()) {
    const on = inverseColors(colors);
    for (const [tone, [bg, fg]] of Object.entries(BANNER)) for (const [part, role] of [['words', fg], ['button', 'primary']]) {
      const r = contrastRatio(on[role], on[bg]);
      if (r < 4.5) low.push(`${where} ${tone} ${part}: ${r.toFixed(2)}`);
    }
  }
  assert.deepEqual(low.slice(0, 10), [], `${low.length} pairs`);
});

test('at reduced contrast the text colour itself is under 4.5:1, and a Banner button reads as well as its words', async () => {
  const low = [];
  for await (const [where, colors] of everyScheme(['reduced'])) {
    const on = inverseColors(colors);
    for (const [tone, [bg, fg]] of Object.entries(BANNER)) {
      const button = contrastRatio(on.primary, on[bg]);
      if (button < Math.min(4.5, contrastRatio(on[fg], on[bg]))) low.push(`${where} ${tone}: ${button.toFixed(2)}`);
    }
  }
  assert.deepEqual(low.slice(0, 10), [], `${low.length} pairs`);
});

test('the accent is the theme role wherever small text can be read in it, and moves no further than it has to', async () => {
  assert.equal(inverseAccent(palette.light), palette.light.inversePrimary);
  let kept = 0, moved = 0;
  for await (const [where, colors] of everyScheme()) {
    const on = inverseColors(colors);
    const lowest = (/** @type {string} */ c) => Math.min(...[on.surface, on.surfaceContainerHighest, on.primaryContainer].map((bg) => contrastRatio(c, bg)));
    const raw = lowest(colors.inversePrimary);
    if (on.primary === colors.inversePrimary) { kept += 1; assert.ok(raw >= 4.5, `${where} keeps ${raw.toFixed(2)}`); continue; }
    moved += 1;
    assert.ok(raw < 4.5, `${where} moved from ${raw.toFixed(2)}`);
    /* The last step brought it over 4.5: one step is worth less than 0.5 here, so a step too many shows. */
    assert.ok(lowest(on.primary) < 5, `${where} moved to ${lowest(on.primary).toFixed(2)}`);
  }
  assert.ok(kept > 0 && moved > 0, `${moved} moved, ${kept} kept`);
});

test('the inverse surface, its text, the shadow and the scrim keep their values, and the inverse accent is the readable one', () => {
  const on = inverseColors(palette.dark);
  for (const role of ['inverseSurface', 'inverseOnSurface', 'shadow', 'scrim']) assert.equal(on[role], palette.dark[role]);
  assert.equal(on.inversePrimary, on.primary);
});

/* #413: `surfaceContainerHigh` draws containers that sit straight on the card, such as an `info` Banner. */
test('a high container shows on the surface and apart from a track and a container', async () => {
  const low = [];
  for await (const [where, colors] of everyScheme(['reduced', 'standard', 'medium', 'high'])) {
    const on = inverseColors(colors);
    for (const [other, least] of /** @type {const} */ ([['surface', 1.05], ['surfaceContainerHighest', 1.04], ['secondaryContainer', 1.1]])) {
      const r = contrastRatio(on.surfaceContainerHigh, on[other]);
      if (r < least) low.push(`${where} against ${other}: ${r.toFixed(3)}`);
    }
  }
  assert.deepEqual(low.slice(0, 10), [], `${low.length} pairs`);
});
