// labelWidth on the web path: a stub `document` with a canvas and a FontFaceSet (node:test runs each file in
// its own process, so the stub does not leak into chartText.test.js, which covers the estimate path).
import test from 'node:test';
import assert from 'node:assert/strict';

let fontsLoaded = false;
let measureCalls = 0;
const ctx = {font: '', measureText: (t) => { measureCalls++; return {width: t.length * 5}; }};
globalThis.document = {
  createElement: () => ({getContext: () => ctx}),
  fonts: {check: () => fontsLoaded},
};
const {labelWidth} = await import('./chartText.js');

test('labelWidth uses the estimate while the web font loads, then the measured width', () => {
  fontsLoaded = false;
  const estimate = labelWidth('Feb');
  assert.ok(estimate > 3 * 5 + 3 * 0.5, 'the conservative estimate, not the fallback-face measurement');
  fontsLoaded = true;
  assert.equal(labelWidth('Feb'), Math.ceil(3 * 5 + 3 * 0.5));
});

test('labelWidth caches a measurement once the font is loaded', () => {
  fontsLoaded = true;
  labelWidth('cached');
  const before = measureCalls;
  labelWidth('cached');
  assert.equal(measureCalls, before);
});

test('labelWidth keeps its measurement cache bounded for streaming values', () => {
  fontsLoaded = true;
  labelWidth('first');
  for (let i = 0; i < 5000; i++) labelWidth(`${i}.5%`);
  const before = measureCalls;
  labelWidth('first');
  assert.equal(measureCalls, before + 1, 'an old entry was evicted, so the cache does not grow without bound');
});
