import test from 'node:test';
import assert from 'node:assert/strict';
import {segmentSemantics} from './segmentSemantics.ts';

test('single-select segments are radios with aria-checked', () => {
  assert.deepEqual(segmentSemantics(false, true), {role: 'radio', checked: true});
  assert.deepEqual(segmentSemantics(false, false), {role: 'radio', checked: false});
});
test('multi-select segments are checkboxes with aria-checked, on purpose', () => {
  assert.deepEqual(segmentSemantics(true, true), {role: 'checkbox', checked: true});
  assert.deepEqual(segmentSemantics(true, false), {role: 'checkbox', checked: false});
});
