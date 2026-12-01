import test from 'node:test';
import assert from 'node:assert/strict';
import {isRtlElement, elementDirection} from './rtl.ts';

/* An element-shaped object that reads its direction through its OWN window (no global DOM at all). */
const el = (direction) => ({nodeType: 1, ownerDocument: {defaultView: {getComputedStyle: () => ({direction})}}});

test('an element whose computed direction is rtl is RTL, whatever the flag says', () => {
  assert.equal(isRtlElement(el('rtl'), false), true);
  assert.equal(isRtlElement(el('rtl'), true), true);
});
test('an element whose computed direction is ltr is LTR, even with the flag on', () => {
  assert.equal(isRtlElement(el('ltr'), true), false);
  assert.equal(isRtlElement(el('ltr'), false), false);
});
test('null, undefined and non-Element values fall back to the flag', () => {
  for (const v of [null, undefined, {}, 'x', 3, {nodeType: 3}]) {
    assert.equal(isRtlElement(v, false), false);
    assert.equal(isRtlElement(v, true), true);
  }
});
test('without a window (native, SSR, detached node) the flag decides', () => {
  for (const v of [{nodeType: 1}, {nodeType: 1, ownerDocument: null}, {nodeType: 1, ownerDocument: {defaultView: null}}, {nodeType: 1, ownerDocument: {defaultView: {}}}]) {
    assert.equal(isRtlElement(v, true), true);
    assert.equal(isRtlElement(v, false), false);
  }
});
test('an unknown computed direction falls back to the flag', () => {
  assert.equal(isRtlElement(el(''), true), true);
  assert.equal(elementDirection(el('')), undefined);
});
test('an element from another realm (an iframe) is read through its own window, not the global one', () => {
  assert.equal(typeof globalThis.Element, 'undefined');
  assert.equal(isRtlElement(el('rtl'), false), true);
});
test('elementDirection reports the computed value', () => {
  assert.equal(elementDirection(el('rtl')), 'rtl');
  assert.equal(elementDirection(el('ltr')), 'ltr');
});
