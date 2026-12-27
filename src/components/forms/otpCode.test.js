import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanCode, isInsertion} from './otpCode.js';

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

test('the caret is 24dp at normal size, grows with the font scale and stops at the dense cap of 2x', async () => {
  const {caretHeight} = await import('./otpCode.js');
  assert.equal(caretHeight(1), 24);
  assert.equal(caretHeight(0.8), 24);
  assert.equal(caretHeight(1.5), 36);
  assert.equal(caretHeight(2), 48);
  assert.equal(caretHeight(3.5), 48);
  assert.equal(caretHeight(NaN), 24);
});

test('an insertion adds to the code at any place and takes nothing out', () => {
  for (const text of ['9123456', '1239456', '1234569', '99123456', '1234456']) assert.equal(isInsertion(text, '123456'), true, text);
  for (const text of ['123456', '12345', '654 321', '1234567890'.slice(1), '923456', '']) assert.equal(isInsertion(text, '123456'), false, text);
});

test('a pasted sentence: the run of exactly the code length wins over other digits', () => {
  assert.equal(cleanCode('Your 2-step code is 482 915', 6, false), '482915');
  assert.equal(cleanCode('Your 2-step code is 482915.', 6, false), '482915');
  assert.equal(cleanCode('Code 482-915 expires in 10 minutes', 6, false), '482915');
  assert.equal(cleanCode('Step 2 482915', 6, false), '482915');
  assert.equal(cleanCode('G-4821 is your code, valid 5 min', 4, false), '4821');
});
test('a pasted text with no run of the code length is cleaned and cut as before', () => {
  assert.equal(cleanCode('12a34b56', 6, false), '123456');
  assert.equal(cleanCode('  987 654 321 ', 6, false), '987654');
  assert.equal(cleanCode('1234567890', 6, false), '123456');
  assert.equal(cleanCode('12a345', 6, false), '12345');
});
test('a pasted text with two candidates: the code that comes first wins, grouped or not', () => {
  assert.equal(cleanCode('482 915 is your code. Ref 103377', 6, false), '482915');
  assert.equal(cleanCode('Code 1234 5678, sent 20261225', 8, false), '12345678');
  assert.equal(cleanCode('482 915 5 min left. Sent 25-12-26', 6, false), '482915');
  assert.equal(cleanCode('Your code is 482\u2013915. Ref 103377', 6, false), '482915');
  for (const between of ['  ', ' - ', '\n', '.', ' \u2013 ', ') ', '_']) assert.equal(cleanCode(`482${between}915. Ref 103377`, 6, false), '482915', between);
});
test('a full date before the code does not fill the field', () => {
  for (const text of [
    'On 25/12/2026 your code is 482915',
    'On 2026-12-25 your code is 482915',
    'Dec 25, 2026: your code is 482915',
    'On 25/12/26 your code is 482915',
    'On 25/12/2026 your code is 482 915',
  ]) assert.equal(cleanCode(text, 6, false), '482915', text);
  assert.equal(cleanCode('25/12/2026 code 12345678', 8, false), '12345678');
});
test('a code split some other way is still found when nothing else looks more like a code', () => {
  assert.equal(cleanCode('12-34-56', 6, false), '123456');
  assert.equal(cleanCode('Your code is 12 34 56', 6, false), '123456');
});
test('a code grouped evenly in any group size is not beaten by a later whole number', () => {
  assert.equal(cleanCode('12 34 56 is your code. Ref 103377', 6, false), '123456');
  assert.equal(cleanCode('1 2 3 4 5 6 is your code. Ref 103377', 6, false), '123456');
  assert.equal(cleanCode('12 34 56 78 is your code. Sent 20261225', 8, false), '12345678');
  assert.equal(cleanCode('123-456-789 is your code. Ref 103377123', 9, false), '123456789');
  // a number on the next line is not part of the spaced group
  assert.equal(cleanCode('Your code: 12 34 56\n10 minutes left. Ref 103377', 6, false), '123456');
  assert.equal(cleanCode('10\n12 34 56 is your code. Ref 103377', 6, false), '123456');
});
test('dates, times and longer spaced numbers still do not beat a whole code', () => {
  for (const text of [
    'On 25-12-26 your code is 482915',
    'On 25.12.26 your code is 482915',
    'At 10:30:45 your code is 482915',
    'Call 01 23 45 67 89. Your code is 482915',
  ]) assert.equal(cleanCode(text, 6, false), '482915', text);
  assert.equal(cleanCode('25/12/26 14:30 code 12345678', 8, false), '12345678');
  assert.equal(cleanCode('12-34 is your code. Ref 1033', 4, false), '1234');
});
