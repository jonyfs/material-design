import test from 'node:test';
import assert from 'node:assert/strict';
import {inkFor} from './swatchInk.js';

/* #234 item 22: the tick colour parsed only #rgb and #rrggbb, so an rgb() swatch gave NaN and fell to white,
   which vanishes on a light swatch. */
test('hex swatches: dark ink on light, light ink on dark', () => {
  assert.equal(inkFor('#ffffff'), '#000000');
  assert.equal(inkFor('#fff'), '#000000');
  assert.equal(inkFor('#1d1b20'), '#ffffff');
});
test('rgb() and rgba() swatches are parsed, not treated as black', () => {
  assert.equal(inkFor('rgb(255, 255, 255)'), '#000000');
  assert.equal(inkFor('rgba(250, 240, 200, 1)'), '#000000');
  assert.equal(inkFor('rgb(20, 20, 60)'), '#ffffff');
});
test('#rrggbbaa keeps its colour channels', () => {
  assert.equal(inkFor('#ffffffff'), '#000000');
});

/* #296 N2: a named colour parsed as transparent black and gave white ink on a light swatch. */
test('named colours resolve to their CSS value', () => {
  assert.equal(inkFor('white'), '#000000');
  assert.equal(inkFor('yellow'), '#000000');
  assert.equal(inkFor('LightGoldenRodYellow'), '#000000');
  assert.equal(inkFor('navy'), '#ffffff');
  assert.equal(inkFor('black'), '#ffffff');
});
/* #296 N2: a translucent swatch shows the surface through it, so the ink is chosen for the composite. */
test('a translucent swatch is composited over the surface before the ink is chosen', () => {
  assert.equal(inkFor('rgba(0, 0, 0, 0.1)', '#ffffff'), '#000000');
  assert.equal(inkFor('#00000010', '#fffbfe'), '#000000');
  assert.equal(inkFor('rgba(255, 255, 255, 0.1)', '#141218'), '#ffffff');
  /* Opaque swatches ignore the surface. */
  assert.equal(inkFor('#1d1b20', '#ffffff'), '#ffffff');
});
test('the surface defaults to white, and transparent shows the surface', () => {
  assert.equal(inkFor('rgba(0, 0, 0, 0.1)'), '#000000');
  assert.equal(inkFor('transparent', '#141218'), '#ffffff');
});
test('the named colour table holds the 148 CSS names plus transparent', async () => {
  const {NAMED_COLOR_COUNT} = await import('./cssNamedColors.js');
  assert.equal(NAMED_COLOR_COUNT, 149);
});
