import test from 'node:test';
import assert from 'node:assert/strict';
import {hintProps, applyHint, rowName} from './a11yProps.ts';

/* A fake DOM node that records attributes. */
const node = () => {
  const a = {};
  return {a, setAttribute: (k, v) => { a[k] = v; }, removeAttribute: (k) => { delete a[k]; }};
};

test('a hint reaches the native prop', () => {
  assert.deepEqual(hintProps('Opens the account'), {accessibilityHint: 'Opens the account'});
});
test('no hint means no native prop at all', () => {
  assert.deepEqual(hintProps(), {});
  assert.deepEqual(hintProps(''), {});
});
test('on the web the hint is written to the node as aria-description', () => {
  const n = node();
  applyHint(n, 'Opens the account');
  assert.equal(n.a['aria-description'], 'Opens the account');
});
test('clearing the hint removes the attribute', () => {
  const n = node();
  applyHint(n, 'x');
  applyHint(n, undefined);
  assert.equal('aria-description' in n.a, false);
});
test('a native view (no setAttribute) or a null ref is ignored', () => {
  assert.doesNotThrow(() => applyHint(null, 'x'));
  assert.doesNotThrow(() => applyHint({}, 'x'));
});

test('a row is named by the caller, else by headline plus supporting text', () => {
  assert.equal(rowName('Edit', undefined, 'Edit shipping address'), 'Edit shipping address');
  assert.equal(rowName('Privacy', 'Control your data'), 'Privacy, Control your data');
  assert.equal(rowName('Inbox'), 'Inbox');
});
