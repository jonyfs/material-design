import test from 'node:test';
import assert from 'node:assert/strict';
import {nextSelection, itemRole, isChecked, flattenGroups} from './menuSelection.js';

test('multiple: toggles membership and keeps order of selection', () => {
  assert.deepEqual(nextSelection('multiple', ['a'], 'b'), ['a', 'b']);
  assert.deepEqual(nextSelection('multiple', ['a', 'b'], 'a'), ['b']);
  assert.deepEqual(nextSelection('multiple', [], 'a'), ['a']);
});

test('single: replaces the selection and re-choosing keeps it (radio semantics)', () => {
  assert.deepEqual(nextSelection('single', ['a'], 'b'), ['b']);
  assert.deepEqual(nextSelection('single', ['a'], 'a'), ['a']);
  assert.deepEqual(nextSelection('single', [], 'a'), ['a']);
});

test('none: selection is never touched', () => {
  assert.deepEqual(nextSelection('none', ['a'], 'b'), ['a']);
});

test('input is not mutated', () => {
  const sel = ['a'];
  nextSelection('multiple', sel, 'b');
  assert.deepEqual(sel, ['a']);
});

test('roles follow the selection mode', () => {
  assert.equal(itemRole('none'), 'menuitem');
  assert.equal(itemRole('single'), 'menuitemradio');
  assert.equal(itemRole('multiple'), 'menuitemcheckbox');
});

test('isChecked is undefined (not false) for plain items so no aria-checked is emitted', () => {
  assert.equal(isChecked('none', ['a'], 'a'), undefined);
  assert.equal(isChecked('single', ['a'], 'a'), true);
  assert.equal(isChecked('multiple', ['a'], 'b'), false);
});

test('flattenGroups indexes items across groups for one roving tab stop', () => {
  const flat = flattenGroups([
    {key: 'g1', items: [{key: 'a'}, {key: 'b'}]},
    {key: 'g2', items: [{key: 'c'}]},
  ]);
  assert.deepEqual(flat.map((f) => [f.groupKey, f.item.key, f.index]), [['g1', 'a', 0], ['g1', 'b', 1], ['g2', 'c', 2]]);
});
