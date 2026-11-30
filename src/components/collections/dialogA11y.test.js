import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogRole, scrimA11y, scrimWebProps, describedBy} from './dialogA11y.ts';

test('on the web the hidden scrim is written as aria-hidden, which react-native-web does not map from accessibilityElementsHidden', () => {
  assert.deepEqual(scrimWebProps(), {'aria-hidden': true});
  assert.deepEqual(scrimWebProps('Close dialog'), {});
});
test('the surface is described by the body only when the body is a message or the dialog is an alert', () => {
  assert.equal(describedBy({role: 'dialog', textBody: true, hasBody: true, id: 'b'}), 'b');
  assert.equal(describedBy({role: 'alertdialog', textBody: false, hasBody: true, id: 'b'}), 'b');
  assert.equal(describedBy({role: 'dialog', textBody: false, hasBody: true, id: 'b'}), undefined);
  assert.equal(describedBy({role: 'alertdialog', textBody: true, hasBody: false, id: 'b'}), undefined);
});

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
