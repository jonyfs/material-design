import test from 'node:test';
import assert from 'node:assert/strict';
import {optionKeys, selectedIndex, duplicateValues} from './selectKeys.ts';

test('optionKeys: unique values keep the value itself as the key, so a row keeps its identity when options move', () => {
  assert.deepEqual(optionKeys(['a', 'b', 'c']), ['a', 'b', 'c']);
  /* An option inserted at the top does not change the keys of the rows below it. */
  assert.deepEqual(optionKeys(['z', 'a', 'b', 'c']).slice(1), ['a', 'b', 'c']);
});

test('optionKeys: a repeated value gets a suffix, and the keys stay unique', () => {
  assert.deepEqual(optionKeys(['trim', 'cut', 'trim', 'trim']), ['trim', 'cut', 'trim#1', 'trim#2']);
});

test('optionKeys: a suffix never collides with a real value that looks like one', () => {
  const keys = optionKeys(['a', 'a', 'a#1']);
  assert.equal(new Set(keys).size, 3);
  assert.equal(keys[0], 'a');
});

test('selectedIndex: the first option with the value is the one selected; -1 when none matches', () => {
  assert.equal(selectedIndex(['haircut', 'trim', 'trim'], 'trim'), 1);
  assert.equal(selectedIndex(['haircut'], 'nope'), -1);
  assert.equal(selectedIndex(['haircut'], undefined), -1);
});

test('duplicateValues: each value that more than one option uses, once, in order (#267: selection is by value)', () => {
  assert.deepEqual(duplicateValues(['haircut', 'trim', 'trim', 'cut', 'cut', 'trim']), ['trim', 'cut']);
  assert.deepEqual(duplicateValues(['a', 'b']), []);
  assert.deepEqual(duplicateValues([]), []);
});
