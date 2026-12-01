import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import tokens from './tokens.js';
import {textFace, withTextFace} from './typeface.js';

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

// Web resolution: the shipped names are native PostScript names, not CSS families.
test('on the web the shipped names resolve to the CSS stacks of tokens/typography.css', () => {
  assert.deepEqual(textFace({typeface: tokens.typeface}, 'plain', 'web'), {fontFamily: 'Roboto, system-ui, sans-serif'});
  assert.deepEqual(textFace({typeface: tokens.typeface}, 'brand', 'web'), {fontFamily: 'Roboto, system-ui, sans-serif'});
  assert.match(textFace({typeface: tokens.typeface}, 'mono', 'web').fontFamily ?? '', /^'Google Sans Mono', 'Roboto Mono', .*monospace$/);
  assert.match(textFace({typeface: tokens.typeface}, 'variable', 'web').fontFamily ?? '', /^'Roboto Flex', Roboto, /);
  for (const role of /** @type {const} */ (['plain', 'brand', 'mono', 'variable'])) {
    const family = textFace({typeface: tokens.typeface}, role, 'web').fontFamily ?? '';
    assert.doesNotMatch(family, /-Regular/, `${role} must not leak a PostScript name into CSS`);
  }
});

test('on the web a consumer face is passed through untouched, and on device the shipped names add nothing', () => {
  assert.deepEqual(textFace({typeface: {...tokens.typeface, plain: 'Acme Sans'}}, 'plain', 'web'), {fontFamily: 'Acme Sans'});
  assert.deepEqual(textFace({typeface: tokens.typeface}, 'plain', 'native'), {});
  assert.deepEqual(textFace({typeface: {...tokens.typeface, plain: 'Acme-Regular'}}, 'plain', 'native'), {fontFamily: 'Acme-Regular'});
});

test('withTextFace puts the theme face first so a caller fontFamily wins, and is idempotent', () => {
  const theme = {typeface: {...tokens.typeface, plain: 'Acme Sans'}};
  assert.deepEqual(withTextFace(undefined, theme, 'plain', 'native'), {fontFamily: 'Acme Sans'});
  assert.deepEqual(withTextFace({color: 'red'}, theme, 'plain', 'native'), [{fontFamily: 'Acme Sans'}, {color: 'red'}]);
  const own = {fontFamily: 'Mine'};
  assert.deepEqual(withTextFace(own, theme, 'plain', 'native'), [{fontFamily: 'Acme Sans'}, own]);
  // Nothing to add: the caller style comes back as the very same value.
  assert.equal(withTextFace(own, {typeface: tokens.typeface}, 'plain', 'native'), own);
});

test('the rn seam injects the theme face into Text and TextInput, reading it from the theme context', () => {
  const rn = readFileSync(fileURLToPath(new URL('../rn.ts', import.meta.url)), 'utf8');
  const impl = readFileSync(fileURLToPath(new URL('../rnText.tsx', import.meta.url)), 'utf8');
  assert.match(rn, /export \{Text, TextInput\} from '\.\/rnText'/);
  assert.match(rn, /export \* from 'react-native'/);
  assert.match(impl, /withTextFace/);
  assert.match(impl, /ThemeContext/);
  assert.match(impl, /forwardRef/);
});
