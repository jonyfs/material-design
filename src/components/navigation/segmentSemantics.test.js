import test from 'node:test';
import assert from 'node:assert/strict';
import {segmentSemantics} from './segmentSemantics.ts';

test('single-select segments are radios that publish aria-checked, never aria-pressed', () => {
  assert.deepEqual(segmentSemantics(false, true), {role: 'radio', checked: true, pressed: undefined});
  assert.deepEqual(segmentSemantics(false, false), {role: 'radio', checked: false, pressed: undefined});
});
test('multi-select segments are toggle buttons that publish aria-pressed, never aria-checked', () => {
  assert.deepEqual(segmentSemantics(true, true), {role: 'button', checked: undefined, pressed: true});
  assert.deepEqual(segmentSemantics(true, false), {role: 'button', checked: undefined, pressed: false});
});
