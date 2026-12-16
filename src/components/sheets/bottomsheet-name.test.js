import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* aria-dialog-name (axe, serious): a modal BottomSheet without a text header had no accessible name. The
   sheet now takes accessibilityLabel for that case, and the two stories that have no header pass one. */
const src = readFileSync(new URL('./BottomSheet.tsx', import.meta.url), 'utf8');
const stories = readFileSync(new URL('./BottomSheet.stories.tsx', import.meta.url), 'utf8');

test('the dialog name falls back to the accessibilityLabel prop when the header is not text', () => {
  assert.match(src, /accessibilityLabel=\{typeof header === 'string' \? header : accessibilityLabel\}/);
  assert.match(src, /accessibilityLabel\?: string;/);
});

test('the two header-less stories name their dialog', () => {
  assert.match(stories, /export const HandleTarget: Story = \{\n  args: \{open: true, onHeightChange: \(\) => \{\}, accessibilityLabel: 'Sheet'\}/);
  assert.match(stories, /export const ExitReturnsFocus: Story = \{\n  args: \{variant: 'modal', accessibilityLabel: 'Sheet'\}/);
});

test('the handle-label story names its dialog too (axe confirmed the violation on it)', () => {
  assert.match(stories, /handleLabel: 'Resize sheet', accessibilityLabel: 'Sheet'\}/);
});
