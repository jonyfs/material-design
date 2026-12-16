import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #206: an interactive segmented list is a set of buttons, so its container is a group, not a list (a list
   needs listitem children, which the buttons are not). On web, aria-selected is not valid on a button, so the
   selected state is sent as aria-pressed only. */
const src = readFileSync(new URL('./SegmentedList.tsx', import.meta.url), 'utf8');

test('the interactive container is a group, not a list', () => {
  assert.match(src, /accessibilityRole=\{interactive \? 'group' : 'list'\}/);
});

test('the web DOM gets no aria-selected on the button rows', () => {
  assert.match(src, /accessibilityState=\{Platform\.OS === 'web' \? undefined : \{selected: on\}\}/);
  assert.match(src, /aria-pressed|webAria\(\{pressed: on\}\)/);
});
