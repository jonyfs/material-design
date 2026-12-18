import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #206 follow-up: a list container needs listitem children; interactive rows are radios or buttons, never listitems. */
const src = readFileSync(new URL('./SegmentedList.tsx', import.meta.url), 'utf8');

test('static rows are listitems inside the list', () => {
  assert.match(src, /<View key=\{i\} accessibilityRole="listitem" style=\{rowStyle\}>\{body\}<\/View>/);
});

test('the container is a list only when static', () => {
  assert.match(src, /const role = selectable \? 'radiogroup' : interactive \? 'group' : 'list';/);
  assert.match(src, /accessibilityRole=\{role as Role as AccessibilityRole\} role=\{role as Role\}/);
});

test('the interactive branch has no listitem role', () => {
  const interactiveBranch = src.slice(src.indexOf('return interactive'), src.indexOf(': <View key={i}'));
  assert.ok(interactiveBranch.length > 0);
  assert.doesNotMatch(interactiveBranch, /listitem/);
});
