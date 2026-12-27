import test from 'node:test';
import assert from 'node:assert/strict';
import {offIconColor, restSizes, thumbSizeAt} from './switch-motion.js';
import {contrastRatio} from '../stateLayer-core.js';
import {loadScheme, catalogueSlugs, loadBaseline} from '../../theme/catalogue-node.js';
import {platformSchemes, platformSlugs} from '../../theme/platform-schemes.js';
import {resolveColors, loadVariantEngine} from '../../theme/resolve.js';

test('the pressed thumb is 28dp from off and from on (M3), 16 and 24 at rest', () => {
  assert.equal(thumbSizeAt(0, 0), 16);
  assert.equal(thumbSizeAt(1, 0), 24);
  assert.equal(thumbSizeAt(0, 1), 28);
  assert.equal(thumbSizeAt(1, 1), 28);
  assert.equal(thumbSizeAt(0, 0.5), 22);
});

test('with icons the thumb rests at 24dp on both ends (M3 with-icon handle) and still presses to 28dp', () => {
  assert.equal(thumbSizeAt(0, 0, true), 24);
  assert.equal(thumbSizeAt(0.5, 0, true), 24);
  assert.equal(thumbSizeAt(1, 0, true), 24);
  assert.equal(thumbSizeAt(0, 1, true), 28);
  assert.equal(thumbSizeAt(1, 1, true), 28);
  assert.equal(thumbSizeAt(0, 0.5, true), 26);
});

test('restSizes is the off and on size the component interpolates between', () => {
  assert.deepEqual(restSizes(false), [16, 24]);
  assert.deepEqual(restSizes(true), [24, 24]);
});

test('the off icon reaches 3:1 on its thumb in every scheme, mode and contrast level', async () => {
  await loadVariantEngine();
  const schemes = [await loadBaseline(), ...platformSlugs.map((s) => platformSchemes[s])];
  for (const slug of catalogueSlugs()) schemes.push(await loadScheme(slug));
  let checked = 0;
  for (const scheme of schemes) {
    for (const mode of ['light', 'dark']) {
      if (!scheme[mode]) continue;
      for (const level of ['reduced', 'standard', 'medium', 'high']) {
        const c = resolveColors({base: scheme[mode], mode, level});
        const icon = offIconColor(c);
        assert.ok(contrastRatio(icon, c.outline) >= 3, `${mode} ${level}: ${icon} on ${c.outline}`);
        /* The M3 token stays wherever it already reads. */
        if (contrastRatio(c.surfaceContainerHighest, c.outline) >= 3) assert.equal(icon, c.surfaceContainerHighest);
        checked++;
      }
    }
  }
  assert.ok(checked > 800);
});
