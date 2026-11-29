import test from 'node:test';
import assert from 'node:assert/strict';
import {glassLayers, contrastRatio, parseColor} from './glass.js';

const DARK = {fg: '#e6e0e9', tint: '#2b2930'};
const LIGHT = {fg: '#1d1b20', tint: '#ece6f0'};

/* Fixed expected values, not recomputed with the module's own blend maths. The floors (0.73 dark, 0.57
   light) are where the 4.5:1 guarantee starts to bind; below 50 intensity the requested opacity wins. */
const EXPECTED = {
  dark: {0: [0, 0.92], 25: [6, 0.795], 50: [12, 0.73], 75: [18, 0.73], 100: [24, 0.73]},
  light: {0: [0, 0.92], 25: [6, 0.795], 50: [12, 0.67], 75: [18, 0.57], 100: [24, 0.57]},
};
for (const [name, theme] of [['dark', DARK], ['light', LIGHT]]) {
  test(`glassLayers returns the known blur and opacity (${name})`, () => {
    for (const [i, [blur, opacity]] of Object.entries(EXPECTED[name])) {
      assert.deepEqual(glassLayers(Number(i), theme), {blur, opacity}, `intensity ${i}`);
    }
  });
}

test('contrastRatio matches published WCAG values', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.ok(Math.abs(contrastRatio('#777777', '#ffffff') - 4.478) < 0.001);
  assert.equal(contrastRatio('#fff', '#000'), 21);
});

test('a low-contrast pair is forced fully opaque by the floor', () => {
  assert.equal(glassLayers(100, {fg: '#888888', tint: '#999999'}).opacity, 1);
});

test('intensity changes blur strength monotonically', () => {
  assert.ok(glassLayers(100, DARK).blur > glassLayers(50, DARK).blur);
  assert.ok(glassLayers(50, DARK).blur > glassLayers(10, DARK).blur);
});

test('out-of-range and non-finite intensity are clamped', () => {
  assert.deepEqual(glassLayers(-20, DARK), glassLayers(0, DARK));
  assert.deepEqual(glassLayers(500, DARK), glassLayers(100, DARK));
  assert.deepEqual(glassLayers(NaN, DARK), glassLayers(50, DARK));
});

test('parseColor reads hex, short hex, rgb(), rgba(), space syntax and names', () => {
  assert.deepEqual(parseColor('#2b2930'), [43, 41, 48]);
  assert.deepEqual(parseColor('#fff'), [255, 255, 255]);
  assert.deepEqual(parseColor('#2b293080'), [43, 41, 48]);
  assert.deepEqual(parseColor('rgb(43, 41, 48)'), [43, 41, 48]);
  assert.deepEqual(parseColor('rgba(43,41,48,0.5)'), [43, 41, 48]);
  assert.deepEqual(parseColor('rgb(43 41 48 / 50%)'), [43, 41, 48]);
  assert.deepEqual(parseColor('Black'), [0, 0, 0]);
});

test('non-hex colours give the same layers as their hex equivalent', () => {
  const hex = glassLayers(50, DARK);
  assert.deepEqual(glassLayers(50, {fg: 'rgb(230, 224, 233)', tint: 'rgba(43, 41, 48, 0.9)'}), hex);
  assert.deepEqual(glassLayers(50, {fg: 'white', tint: 'black'}), glassLayers(50, {fg: '#ffffff', tint: '#000000'}));
});

test('unparseable colours fall back to a fully opaque tint instead of NaN', () => {
  for (const bad of ['hsl(0 0% 50%)', 'var(--x)', 'notacolor', '', undefined, 'rgb(300,0,0)']) {
    const r = glassLayers(100, {fg: bad, tint: '#2b2930'});
    assert.equal(r.opacity, 1, String(bad));
    assert.ok(Number.isFinite(r.blur));
  }
  assert.ok(Number.isNaN(contrastRatio('hsl(0 0% 50%)', '#fff')));
});
