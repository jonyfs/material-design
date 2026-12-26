import test from 'node:test';
import assert from 'node:assert/strict';
import tokens from './tokens.js';
import {headingStyles} from './typeface.js';

/* What a React Native `style` array resolves to: nested arrays flattened, later entries win. */
const flat = (list) => Object.assign({}, ...list.flat(Infinity).filter(Boolean));
const family = ({brand = tokens.typeface.brand, web, axisStyle = {}, style}) => flat(headingStyles({
  theme: {typeface: {...tokens.typeface, brand}},
  web,
  base: [{fontSize: 40}],
  axisStyle,
  style,
  styleFamily: style?.fontFamily,
})).fontFamily;

test('on device a heading draws in the consumer brand, under the caller style', () => {
  assert.equal(family({brand: 'Acme-Display', web: false, axisStyle: {fontWeight: '400'}}), 'Acme-Display');
  assert.equal(family({brand: 'Acme-Display', web: false, style: {fontFamily: 'Mine'}}), 'Mine');
});

test('on device the shipped brand adds no font name', () => {
  assert.equal(family({web: false}), undefined);
});

test('on the web a branded type role does not replace the variable font of the axes', () => {
  const axisStyle = {fontFamily: "'Roboto Flex', sans-serif"};
  assert.equal(family({brand: 'Acme-Display', web: true, axisStyle, style: {fontFamily: 'Acme-Display'}}), axisStyle.fontFamily);
  assert.equal(family({brand: 'Acme-Display', web: true, axisStyle, style: {fontFamily: 'Mine'}}), 'Mine');
});
