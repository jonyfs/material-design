// labelWidth on the web path: a stub `document` with a canvas and a FontFaceSet (node:test runs each file in
// its own process, so the stub does not leak into chartText.test.js, which covers the estimate path).
import test from 'node:test';
import assert from 'node:assert/strict';

let fontsLoaded = false;
let measureCalls = 0;
const fonts = [];
const ctx = {font: '', measureText: (t) => { measureCalls++; fonts.push(ctx.font); return {width: t.length * 5}; }};
globalThis.document = {
  createElement: () => ({getContext: () => ctx}),
  fonts: {check: () => fontsLoaded},
};
const {labelWidth, tickLabelWidth, thinLabels} = await import('./chartText.js');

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

test('tickLabelWidth and thinLabels measure in the face the chart draws its labels in', () => {
  // Labels draw in the consumer theme face; measuring them in the shipped face sized the gutter for another font.
  fontsLoaded = true;
  fonts.length = 0;
  tickLabelWidth(['gutter-face'], 6, 'Acme Sans');
  assert.ok(fonts.some(f => f.endsWith(' Acme Sans')), fonts.join(' | '));
  fonts.length = 0;
  thinLabels(['thin-a', 'thin-b'], 300, 6, 'Acme Sans');
  assert.ok(fonts.length > 0 && fonts.every(f => f.endsWith(' Acme Sans')), fonts.join(' | '));
  fonts.length = 0;
  tickLabelWidth(['default-face'], 6);
  assert.ok(fonts.every(f => !f.includes('Acme')), 'without a face the shipped face is used');
});
