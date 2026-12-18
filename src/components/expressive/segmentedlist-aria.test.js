import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #206: a single-choice segmented list (one with `selectedIndex`) follows SegmentedButton: a radiogroup of
   radios with `checked` state and aria-checked. A list with only `onSelect` is a group of action buttons.
   Neither publishes aria-pressed or `selected`. */
const src = readFileSync(new URL('./SegmentedList.tsx', import.meta.url), 'utf8');

test('the container is a radiogroup when selectable, a group for action rows, a list when static', () => {
  assert.match(src, /selectable \? 'radiogroup' : interactive \? 'group' : 'list'/);
});

test('selectable rows are radios with checked state, like SegmentedButton', () => {
  assert.match(src, /accessibilityRole=\{selectable \? 'radio' : 'button'\}/);
  assert.match(src, /accessibilityState=\{selectable \? \{checked: on\} : undefined\}/);
  assert.match(src, /aria-checked=\{selectable \? on : undefined\}/);
});

test('no row publishes aria-pressed or the selected state', () => {
  assert.doesNotMatch(src, /pressed: on|aria-pressed|selected: on/);
});

test('only selectable rows take roving focus, so arrow keys never fire an action row', () => {
  assert.match(src, /useRovingFocus\(items\.length, \{active: selectedIndex \?\? 0, orientation: 'both'/);
  assert.match(src, /\.\.\.\(selectable \? roving\(i\) : \{\}\)/);
});
