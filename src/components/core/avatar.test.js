import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AVATAR_COLORS, avatarRoles, contentScale, avatarFit} from './core-text.js';
import {catalogueSlugs, loadScheme, loadBaseline} from '../../theme/catalogue-node.js';
import {contrastAdjust} from '../../theme/contrast.js';
import {contrastRatio} from '../stateLayer-core.js';
import {inverseColors} from './inverseTheme.js';

test('avatarRoles pairs a container role with its on-colour, and nothing for no colour', () => {
  assert.deepEqual(avatarRoles('primary'), ['primary', 'onPrimary']);
  assert.deepEqual(avatarRoles('errorContainer'), ['errorContainer', 'onErrorContainer']);
  assert.deepEqual(avatarRoles('surfaceContainerHighest'), ['surfaceContainerHighest', 'onSurfaceVariant']);
  assert.equal(avatarRoles(undefined), undefined);
  assert.equal(avatarRoles('#ff00ff'), undefined);
  assert.equal(avatarRoles('toString'), undefined);
});

test('every avatar colour keeps initials at 4.5:1 in every catalogue scheme, mode, contrast level and inverse surface', async () => {
  const schemes = [['baseline', await loadBaseline()]];
  for (const slug of catalogueSlugs()) schemes.push([slug, await loadScheme(slug)]);
  const low = [];
  for (const [slug, scheme] of schemes) {
    for (const mode of ['light', 'dark']) {
      const raw = scheme[mode];
      const variants = [raw, inverseColors(raw), ...['reduced', 'standard', 'medium', 'high'].map((l) => contrastAdjust(raw, l))];
      for (const [i, colors] of variants.entries()) {
        for (const color of AVATAR_COLORS) {
          const [bg, fg] = avatarRoles(color);
          const ratio = contrastRatio(colors[fg], colors[bg]);
          if (!(ratio >= 4.5)) low.push(`${slug} ${mode} #${i} ${color} ${ratio}`);
        }
      }
    }
  }
  assert.deepEqual(low, []);
});

const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const diamond = [[0, -1], [1, 0], [0, 1], [-1, 0]];

test('contentScale leaves content that fits alone', () => {
  assert.equal(contentScale(square, 0.6, 0.3), 1);
});

test('contentScale shrinks a box until its corners are inside the shape', () => {
  /* In a diamond |x| + |y| <= 1, so a 0.8 x 0.8 half box fits at 1 / 1.6. */
  const k = contentScale(diamond, 0.8, 0.8);
  assert.ok(k <= 0.625 && k > 0.6, String(k));
});

test('avatarFit gives two wide capitals more room than one letter', () => {
  const two = avatarFit(diamond, 'WM', 0.8);
  const one = avatarFit(diamond, 'W', 0.8);
  /* |x| + |y| <= 1 against half boxes of 0.72 + 0.288 and 0.4 + 0.288. */
  assert.ok(two <= 1 / 1.008 && two > 0.96, String(two));
  assert.equal(one, 1);
  assert.ok(avatarFit(diamond, '', 0.8) <= 1);
});

test('avatarFit gives full-width glyphs (CJK) a wider and taller box than capitals', () => {
  /* Each is 1em wide and about 0.9em tall: in the diamond that is a 0.8 + 0.368 half box at em 0.8. */
  const two = avatarFit(diamond, '李明', 0.8);
  assert.ok(two <= 1 / 1.168 && two > 0.82, String(two));
  assert.ok(avatarFit(diamond, 'WM', 0.8) > two);
});

/* Web text has a font scale of 1, so no story reaches a larger one: the wiring is checked from the source. */
test('initials in a named shape do not scale with the system text size, which would take them off the fill', () => {
  const src = readFileSync(new URL('./Avatar.tsx', import.meta.url), 'utf8');
  assert.match(src, /<Text allowFontScaling=\{!named\}/);
});
