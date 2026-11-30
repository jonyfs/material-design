import test from 'node:test';
import assert from 'node:assert/strict';
import {opaqueColor, pickParentBackground} from './a11y-core.js';

test('opaqueColor keeps an opaque colour and drops a translucent or missing one', () => {
  assert.equal(opaqueColor('rgb(10, 20, 30)'), 'rgb(10, 20, 30)');
  assert.equal(opaqueColor('rgba(10, 20, 30, 1)'), 'rgba(10, 20, 30, 1)');
  assert.equal(opaqueColor('rgba(10, 20, 30, 0.5)'), null);
  assert.equal(opaqueColor('rgba(0, 0, 0, 0)'), null);
  assert.equal(opaqueColor('transparent'), null);
  assert.equal(opaqueColor(''), null);
  assert.equal(opaqueColor(undefined), null);
});

test('pickParentBackground prefers what was read, then the caller fallback, then the theme surface', () => {
  assert.equal(pickParentBackground('rgb(1, 2, 3)', '#111111', '#fef7ff'), 'rgb(1, 2, 3)');
  assert.equal(pickParentBackground(null, '#111111', '#fef7ff'), '#111111');
  assert.equal(pickParentBackground(null, undefined, '#fef7ff'), '#fef7ff');
});

test('with no provider, no parent and no platform support, the result is still a colour', () => {
  // Outside any provider useTheme() hands back the baseline scheme, so `surface` is always a string.
  assert.equal(typeof pickParentBackground(null, undefined, '#fef7ff'), 'string');
});
