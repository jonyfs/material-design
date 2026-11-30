import test from 'node:test';
import assert from 'node:assert/strict';
import tokens from './tokens.js';
import {textFace} from './typeface.js';

test('textFace returns the custom plain family of the theme', () => {
  assert.deepEqual(textFace({typeface: {...tokens.typeface, plain: 'Acme Sans'}}), {fontFamily: 'Acme Sans'});
});

test('textFace reads the requested role', () => {
  assert.deepEqual(textFace({typeface: {...tokens.typeface, brand: 'Acme Display'}}, 'brand'), {fontFamily: 'Acme Display'});
});

test('textFace adds nothing under the shipped typeface, so the inherited face is kept', () => {
  assert.deepEqual(textFace({typeface: tokens.typeface}), {});
  assert.deepEqual(textFace(tokens), {});
});

test('textFace adds nothing when the theme or the role is missing', () => {
  assert.deepEqual(textFace(undefined), {});
  assert.deepEqual(textFace({}), {});
  assert.deepEqual(textFace({typeface: {plain: ''}}), {});
});
