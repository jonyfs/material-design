import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #206 follow-up: a list container needs listitem children, and an interactive list is a group of buttons. */
const src = readFileSync(new URL('./SegmentedList.tsx', import.meta.url), 'utf8');

test('static rows are listitems inside the list', () => {
  assert.match(src, /<View key=\{i\} accessibilityRole="listitem" style=\{rowStyle\}>\{body\}<\/View>/);
});

test('the container is a list only when static, and a group when interactive', () => {
  assert.match(src, /accessibilityRole=\{interactive \? 'group' : 'list'\}/);
});

test('the interactive branch has no listitem role', () => {
  const interactiveBranch = src.slice(src.indexOf('return interactive'), src.indexOf(': <View key={i}'));
  assert.ok(interactiveBranch.length > 0);
  assert.doesNotMatch(interactiveBranch, /listitem/);
});
