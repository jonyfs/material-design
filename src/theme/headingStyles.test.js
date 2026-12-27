import test from 'node:test';
import assert from 'node:assert/strict';
import tokens from './tokens.js';
import {headingStyles, withBrandTypescale} from './typeface.js';

/* What a React Native `style` array resolves to: nested arrays flattened, later entries win. */
const flat = (list) => Object.assign({}, ...list.flat(Infinity).filter(Boolean));
const family = ({brand = tokens.typeface.brand, web, axisStyle = {}, style}) => flat(headingStyles({
  theme: {typeface: {...tokens.typeface, brand}},
  web,
  base: [{fontSize: 40}],
  axisStyle,
  style,
})).fontFamily;

/** A typescale entry as `useTheme()` hands it out under `brand`. */
const role = (brand) => withBrandTypescale({typeface: {...tokens.typeface, brand}, typescale: {titleLarge: {fontSize: 22}}}).typescale.titleLarge;

test('on device a heading draws in the consumer brand, under the caller style', () => {
  assert.equal(family({brand: 'Acme-Display', web: false, axisStyle: {fontWeight: '400'}}), 'Acme-Display');
  assert.equal(family({brand: 'Acme-Display', web: false, style: {fontFamily: 'Mine'}}), 'Mine');
});

test('on device the shipped brand adds no font name', () => {
  assert.equal(family({web: false}), undefined);
});

test('on the web a branded type role does not replace the variable font of the axes', () => {
  const axisStyle = {fontFamily: "'Roboto Flex', sans-serif"};
  const branded = role('Acme-Display');
  for (const style of [branded, {...branded, fontSize: 30}, [branded, {color: 'red'}], [[{fontFamily: 'Mine'}], branded]]) {
    assert.equal(family({brand: 'Acme-Display', web: true, axisStyle, style}), axisStyle.fontFamily);
  }
  assert.equal(family({brand: 'Acme-Display', web: true, axisStyle, style: {fontFamily: 'Mine'}}), 'Mine');
});

test('on the web a family the caller wrote wins, even when it is the brand name', () => {
  const axisStyle = {fontFamily: "'Roboto Flex', sans-serif"};
  for (const style of [{fontFamily: 'Acme-Display'}, [role('Acme-Display'), {fontFamily: 'Acme-Display'}]]) {
    assert.equal(family({brand: 'Acme-Display', web: true, axisStyle, style}), 'Acme-Display');
  }
});

test('on the web a type role branded by an outer provider with another brand keeps the axes too', () => {
  const axisStyle = {fontFamily: "'Roboto Flex', sans-serif"};
  for (const brand of ['Inner-Display', tokens.typeface.brand]) {
    assert.equal(family({brand, web: true, axisStyle, style: role('Outer-Display')}), axisStyle.fontFamily);
  }
});
