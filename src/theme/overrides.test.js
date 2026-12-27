import test from 'node:test';
import assert from 'node:assert/strict';
import tokens from './tokens.js';
import {overrideShape, overrideTypescale} from './overrides.js';
import {headingStyles, withBrandTypescale} from './typeface.js';

test('without an override the token objects come back as they are', () => {
  assert.equal(overrideShape(tokens.shape, undefined), tokens.shape);
  assert.equal(overrideTypescale(tokens.typescale, undefined), tokens.typescale);
});

test('a shape override replaces only the steps it names', () => {
  assert.deepEqual(overrideShape(tokens.shape, {medium: 2}), {...tokens.shape, medium: 2});
  assert.equal(tokens.shape.medium, 12);
});

test('a typescale override is merged into each role it names', () => {
  const out = overrideTypescale(tokens.typescale, {titleLarge: {fontFamily: 'Acme'}});
  assert.deepEqual(out.titleLarge, {...tokens.typescale.titleLarge, fontFamily: 'Acme'});
  assert.equal(out.bodyLarge, tokens.typescale.bodyLarge);
  assert.equal('fontFamily' in tokens.typescale.titleLarge, false);
});

const themeWith = (brand, typescale) => ({typescale, typeface: {...tokens.typeface, brand}});
const branded = withBrandTypescale(themeWith('Outer-Display', tokens.typescale)).typescale.titleLarge;

test('a type role copied from a branded theme keeps its marker, so the theme under it can swap the face', () => {
  const typescale = overrideTypescale(tokens.typescale, {titleLarge: {...branded, fontSize: 30}});
  const shipped = withBrandTypescale(themeWith(tokens.typeface.brand, typescale)).typescale.titleLarge;
  assert.equal('fontFamily' in shipped, false);
  assert.equal(shipped.fontSize, 30);
  assert.equal(withBrandTypescale(themeWith('Inner-Display', typescale)).typescale.titleLarge.fontFamily, 'Inner-Display');
});

test('a fontFamily written in an override wins over the brand, in the typescale and in headingStyles', () => {
  const typescale = overrideTypescale(tokens.typescale, {titleLarge: {fontFamily: 'Mine'}});
  const theme = withBrandTypescale(themeWith('Acme-Display', typescale));
  assert.equal(theme.typescale.titleLarge.fontFamily, 'Mine');
  const list = headingStyles({theme, web: true, base: {}, axisStyle: {fontFamily: 'Flex'}, style: theme.typescale.titleLarge});
  assert.equal(Object.assign({}, ...list.flat(Infinity).filter(Boolean)).fontFamily, 'Mine');
});

test('a shape step given as undefined keeps the token, so an optional brand value cannot square the corners', () => {
  assert.deepEqual(overrideShape(tokens.shape, {medium: undefined, large: 2}), {...tokens.shape, large: 2});
});

test('a type style property given as undefined keeps the token and the brand marker', () => {
  const out = overrideTypescale(tokens.typescale, {titleLarge: {fontSize: undefined}, bodyLarge: {fontFamily: undefined}});
  assert.deepEqual(out.titleLarge, tokens.typescale.titleLarge);
  assert.equal('fontFamily' in out.bodyLarge, false);
  const copied = overrideTypescale(tokens.typescale, {titleLarge: {...branded, fontSize: undefined}});
  assert.equal('fontFamily' in withBrandTypescale(themeWith(tokens.typeface.brand, copied)).typescale.titleLarge, false);
});
