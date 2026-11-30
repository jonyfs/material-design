import test from 'node:test';
import assert from 'node:assert/strict';
import {selectName, typeaheadIndex} from './selectA11y.ts';

test('the name is the label followed by the chosen value', () => {
  assert.equal(selectName({label: 'Service', valueText: 'Coloring'}), 'Service, Coloring');
});
test('with nothing chosen the placeholder takes the value slot', () => {
  assert.equal(selectName({label: 'Service', placeholder: 'Select'}), 'Service, Select');
});
test('an error text is appended after the value', () => {
  assert.equal(selectName({label: 'Service', valueText: 'Coloring', errorText: 'A service is required'}), 'Service, Coloring, A service is required');
});
test('no label: the value alone, and nothing is rendered as undefined', () => {
  assert.equal(selectName({valueText: 'Coloring'}), 'Coloring');
  assert.equal(selectName({}), undefined);
});

const labels = ['Haircut', 'Coloring', 'Cleaning', 'Manicure'];
test('typeahead goes to the first label starting with the typed text, after the current one', () => {
  assert.equal(typeaheadIndex(labels, 'm', 0), 3);
  assert.equal(typeaheadIndex(labels, 'c', 0), 1);
  assert.equal(typeaheadIndex(labels, 'c', 1), 2);
});
test('typeahead wraps and is case-insensitive', () => {
  assert.equal(typeaheadIndex(labels, 'C', 2), 1);
  assert.equal(typeaheadIndex(labels, 'h', 3), 0);
});
test('a growing buffer stays on a label that still matches, and no match returns -1', () => {
  assert.equal(typeaheadIndex(labels, 'cl', 1), 2);
  assert.equal(typeaheadIndex(labels, 'co', 1), 1);
  assert.equal(typeaheadIndex(labels, 'z', 0), -1);
  assert.equal(typeaheadIndex(labels, '', 0), -1);
});
