import test from 'node:test';
import assert from 'node:assert/strict';
import {crestInk} from './crestInk.js';

test('white on dark fills, near black on light fills', () => {
  assert.strictEqual(crestInk('#000000'), '#FFFFFF');
  assert.strictEqual(crestInk('#6750A4'), '#FFFFFF');
  assert.strictEqual(crestInk('#FFFFFF'), '#1B1B1F');
  assert.strictEqual(crestInk('#FFD54F'), '#1B1B1F');
});

test('the short form of a colour reads like the long one', () => {
  assert.strictEqual(crestInk('#fff'), crestInk('#ffffff'));
  assert.strictEqual(crestInk('#000'), crestInk('#000000'));
});
