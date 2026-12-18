import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #205 (axe aria-required-children, critical): multiple selection was a list of checkboxes with no listitems.
   Checkboxes belong in a group, as SegmentedButton does for multi-select. */
const src = readFileSync(new URL('./ServiceSelect.tsx', import.meta.url), 'utf8');

test('multiple selection is a group of checkboxes, single selection a radiogroup', () => {
  assert.doesNotMatch(src, /multiple \? 'list' : 'radiogroup'/);
  assert.match(src, /\(multiple \? 'group' : 'radiogroup'\) as Role as AccessibilityRole/);
});
