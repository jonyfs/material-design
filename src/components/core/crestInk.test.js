import test from 'node:test';
import assert from 'node:assert/strict';
import {crestInk} from './crestInk.js';

test('white on dark fills, near black on light fills', () => {
  assert.strictEqual(crestInk('#000000'), '#FFFFFF');
  assert.strictEqual(crestInk('#6750A4'), '#FFFFFF');
  assert.strictEqual(crestInk('#FFFFFF'), '#000000');
  assert.strictEqual(crestInk('#FFD54F'), '#000000');
});

const luminance = (hex) => [1, 3, 5].reduce((sum, at, i) => {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('the code reads at 4.5:1 or more on any seed', () => {
  const greys = Array.from({length: 256}, (_, v) => '#' + v.toString(16).padStart(2, '0').repeat(3));
  for (const seed of [...greys, '#8A6D2F', '#A87334', '#6D3FE0', '#E0527A', '#17494D', '#2E9E6B', '#FF0000', '#00897B']) {
    const ratio = contrast(crestInk(seed), seed);
    assert.ok(ratio >= 4.5, `${seed}: ${ratio.toFixed(2)}`);
  }
});

test('the short form of a colour reads like the long one', () => {
  assert.strictEqual(crestInk('#fff'), crestInk('#ffffff'));
  assert.strictEqual(crestInk('#000'), crestInk('#000000'));
});

test('an rgb() colour and a colour name get the ink of the same hex', () => {
  assert.strictEqual(crestInk('rgb(255, 213, 79)'), crestInk('#FFD54F'));
  assert.strictEqual(crestInk('rgba(103, 80, 164, 1)'), crestInk('#6750A4'));
  assert.strictEqual(crestInk('gold'), '#000000');
  assert.strictEqual(crestInk('navy'), '#FFFFFF');
});

test('a seed that cannot be read keeps white ink, as it always did', () => {
  for (const seed of ['var(--brand)', 'transparent', 'rgba(0, 0, 0, 0)', 'oklch(0.9 0.1 90)', 'hsl(60, 100%, 80%)', 'brand', '#12']) {
    assert.strictEqual(crestInk(seed), '#FFFFFF', seed);
  }
});

test('four-digit hex and percentage rgb() seeds get the ink of the same colour', () => {
  assert.strictEqual(crestInk('#ffff'), '#000000');
  assert.strictEqual(crestInk('#000f'), '#FFFFFF');
  assert.strictEqual(crestInk('rgb(100%, 100%, 100%)'), '#000000');
  assert.strictEqual(crestInk('rgb(100% 83.5% 31% / 100%)'), '#000000');
  assert.strictEqual(crestInk('rgba(40%, 31%, 64%, 1)'), '#FFFFFF');
  assert.strictEqual(crestInk('#fff0'), '#FFFFFF', 'fully transparent');
});
