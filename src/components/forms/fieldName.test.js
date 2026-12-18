import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldName} from './fieldName.ts';

/* #234 item 20: aria-required is web-only, so on device a required field said nothing about it: the visible " *"
   is not reliably announced. Native names carry "required"; the web keeps aria-required and a clean name. */
test('native: a required field says so in its name', () => {
  assert.equal(fieldName({label: 'Email', required: true, web: false}), 'Email, required');
});
test('web: the name stays the label; aria-required carries it', () => {
  assert.equal(fieldName({label: 'Email', required: true, web: true}), 'Email');
});
test('native: required comes before the error message', () => {
  assert.equal(fieldName({label: 'Email', required: true, error: true, errorText: 'Enter an email', web: false}), 'Email, required, Enter an email');
});
test('native: an error rides in the name (RN has no aria-invalid); web links it with describedby instead', () => {
  assert.equal(fieldName({label: 'Email', error: true, supporting: 'Work address', web: false}), 'Email, Work address');
  assert.equal(fieldName({label: 'Email', error: true, errorText: 'Enter an email', web: true}), 'Email');
});
test('an explicit accessibilityLabel wins over the visible label', () => {
  assert.equal(fieldName({label: 'Email', accessibilityLabel: 'Work email', required: true, web: false}), 'Work email, required');
});
test('a custom required word, for non-English apps', () => {
  assert.equal(fieldName({label: 'E-mail', required: true, requiredLabel: 'obligatorio', web: false}), 'E-mail, obligatorio');
});
