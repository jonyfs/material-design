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
