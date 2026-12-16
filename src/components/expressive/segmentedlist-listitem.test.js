import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #206 follow-up: a static segmented list is a list, so each row must be a listitem. */
const src = readFileSync(new URL('./SegmentedList.tsx', import.meta.url), 'utf8');

test('static rows are listitems inside the list', () => {
  assert.match(src, /<View key=\{i\} accessibilityRole="listitem" style=\{rowStyle\}>\{body\}<\/View>/);
});
