import test from 'node:test';
import assert from 'node:assert/strict';
import {isRtlElement, elementDirection} from './rtl.ts';

class FakeElement {}
function withDom(direction, fn) {
  const prevE = globalThis.Element, prevG = globalThis.getComputedStyle;
  globalThis.Element = FakeElement;
  globalThis.getComputedStyle = () => ({direction});
  try { fn(); } finally {
    if (prevE === undefined) delete globalThis.Element; else globalThis.Element = prevE;
    if (prevG === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = prevG;
  }
}

test('an element whose computed direction is rtl is RTL, whatever the flag says', () => {
  withDom('rtl', () => { assert.equal(isRtlElement(new FakeElement(), false), true); assert.equal(isRtlElement(new FakeElement(), true), true); });
});
test('an element whose computed direction is ltr is LTR, even with the flag on', () => {
  withDom('ltr', () => { assert.equal(isRtlElement(new FakeElement(), true), false); assert.equal(isRtlElement(new FakeElement(), false), false); });
});
test('null, undefined and non-Element values fall back to the flag', () => {
  withDom('rtl', () => {
    for (const v of [null, undefined, {}, 'x', 3]) { assert.equal(isRtlElement(v, false), false); assert.equal(isRtlElement(v, true), true); }
  });
});
test('without a DOM (native, SSR) the flag decides', () => {
  assert.equal(typeof globalThis.getComputedStyle, 'undefined');
  assert.equal(isRtlElement(new FakeElement(), true), true);
  assert.equal(isRtlElement(new FakeElement(), false), false);
});
test('an unknown computed direction falls back to the flag', () => {
  withDom('', () => { assert.equal(isRtlElement(new FakeElement(), true), true); assert.equal(elementDirection(new FakeElement()), undefined); });
});
test('elementDirection reports the computed value', () => {
  withDom('rtl', () => assert.equal(elementDirection(new FakeElement()), 'rtl'));
});
