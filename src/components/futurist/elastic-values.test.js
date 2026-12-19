// Per-child animated values of ElasticRow / ElasticPress (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {lazyValue, valuesByKey, childDisabled, uniqueKeys} from './elastic-values.js';

test('lazyValue builds the value once, on the first call only', () => {
  const ref = {current: null};
  let made = 0;
  const make = () => ({n: ++made});
  const a = lazyValue(ref, make);
  const b = lazyValue(ref, make);
  assert.equal(made, 1);
  assert.equal(a, b);
});

test('valuesByKey keeps each value with its child key when rows reorder', () => {
  const store = new Map();
  let n = 0;
  const make = () => ({id: n++});
  const [a, b, c] = valuesByKey(store, ['a', 'b', 'c'], make);
  const after = valuesByKey(store, ['c', 'a', 'b'], make);
  assert.deepEqual(after, [c, a, b]);
  assert.equal(n, 3);
});

test('valuesByKey creates values for new keys and drops removed ones', () => {
  const store = new Map();
  const make = () => ({});
  const [a] = valuesByKey(store, ['a', 'b'], make);
  const after = valuesByKey(store, ['a', 'z'], make);
  assert.equal(after[0], a);
  assert.ok(after[1]);
  assert.deepEqual([...store.keys()].sort(), ['a', 'z']);
});

test('childDisabled reads disabled, accessibilityState.disabled and aria-disabled', () => {
  assert.equal(childDisabled({props: {disabled: true}}), true);
  assert.equal(childDisabled({props: {accessibilityState: {disabled: true}}}), true);
  assert.equal(childDisabled({props: {'aria-disabled': true}}), true);
  assert.equal(childDisabled({props: {'aria-disabled': 'true'}}), true);
});

test('childDisabled is false for enabled children and non-elements', () => {
  assert.equal(childDisabled({props: {disabled: false}}), false);
  assert.equal(childDisabled({props: {}}), false);
  assert.equal(childDisabled('text'), false);
  assert.equal(childDisabled(null), false);
});

test('uniqueKeys keeps distinct keys and suffixes repeats, so duplicate child keys never share a value', () => {
  assert.deepEqual(uniqueKeys(['.$a', '.$b']), ['.$a', '.$b']);
  assert.deepEqual(uniqueKeys(['.$a', '.$a', '.$a']), ['.$a', '.$a#1', '.$a#2']);
  const store = new Map();
  const [x, y] = valuesByKey(store, uniqueKeys(['.$a', '.$a']), () => ({}));
  assert.notEqual(x, y);
});
