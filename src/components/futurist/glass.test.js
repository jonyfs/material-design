import test from 'node:test';
import assert from 'node:assert/strict';
import {glassLayers, contrastRatio} from './glass.js';

const DARK = {fg: '#e6e0e9', tint: '#2b2930'};
const LIGHT = {fg: '#1d1b20', tint: '#ece6f0'};

/* Worst-case contrast of the text against the blended panel, over the two extreme backdrops. */
function worst({fg, tint}, opacity) {
  const mix = (b) => '#' + [0, 1, 2].map((i) => {
    const t = parseInt(tint.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.round(t * opacity + b * (1 - opacity)).toString(16).padStart(2, '0');
  }).join('');
  return Math.min(contrastRatio(fg, mix(0)), contrastRatio(fg, mix(255)));
}

test('intensity changes blur strength monotonically', () => {
  assert.equal(glassLayers(0, DARK).blur, 0);
  assert.ok(glassLayers(100, DARK).blur > glassLayers(50, DARK).blur);
  assert.ok(glassLayers(50, DARK).blur > glassLayers(10, DARK).blur);
});

test('intensity changes tint opacity where contrast allows it', () => {
  assert.ok(glassLayers(100, DARK).opacity < glassLayers(0, DARK).opacity);
});

for (const [name, theme] of [['dark', DARK], ['light', LIGHT]]) {
  test(`text stays at 4.5:1 over any backdrop at every intensity (${name})`, () => {
    for (let i = 0; i <= 100; i += 5) {
      const {opacity} = glassLayers(i, theme);
      assert.ok(worst(theme, opacity) >= 4.5 - 1e-6, `intensity ${i}: ${worst(theme, opacity)}`);
    }
  });
}

test('out-of-range and non-finite intensity are clamped', () => {
  assert.deepEqual(glassLayers(-20, DARK), glassLayers(0, DARK));
  assert.deepEqual(glassLayers(500, DARK), glassLayers(100, DARK));
  assert.deepEqual(glassLayers(NaN, DARK), glassLayers(50, DARK));
});
