import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanCode} from './otpCode.js';

test('digits: spaces, dashes and letters are dropped, then the code is cut to length', () => {
  assert.equal(cleanCode('123 456', 6, false), '123456');
  assert.equal(cleanCode('123-456', 6, false), '123456');
  assert.equal(cleanCode('12a34b56', 6, false), '123456');
  assert.equal(cleanCode('  987 654 321 ', 6, false), '987654');
  assert.equal(cleanCode('', 6, false), '');
});
test('a code longer than length is cut AFTER cleaning, not before', () => {
  // a native maxLength cut the raw text first: "123 456" became "123 45", then "12345"
  assert.notEqual(cleanCode('123 456', 6, false), '12345');
  assert.equal(cleanCode('1234567890', 6, false), '123456');
});
test('alphanumeric: letters kept and upper-cased, punctuation dropped', () => {
  assert.equal(cleanCode('ab-12 cd', 6, true), 'AB12CD');
  assert.equal(cleanCode('abcdefghij', 8, true), 'ABCDEFGH');
});
test('non-string input is treated as empty', () => {
  assert.equal(cleanCode(undefined, 6, false), '');
  assert.equal(cleanCode(null, 6, false), '');
});
