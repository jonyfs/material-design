import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogRole, scrimA11y} from './dialogA11y.ts';

test('the role defaults to dialog and is alertdialog only when asked', () => {
  assert.equal(dialogRole(), 'dialog');
  assert.equal(dialogRole('dialog'), 'dialog');
  assert.equal(dialogRole('alertdialog'), 'alertdialog');
  assert.equal(dialogRole('alert'), 'dialog');
});
test('without a dismiss label the scrim stays hidden from assistive technology', () => {
  assert.deepEqual(scrimA11y(), {hidden: true, accessibilityLabel: undefined, accessibilityRole: undefined});
});
test('with a dismiss label the scrim is a named button', () => {
  assert.deepEqual(scrimA11y('Close dialog'), {hidden: false, accessibilityLabel: 'Close dialog', accessibilityRole: 'button'});
});
