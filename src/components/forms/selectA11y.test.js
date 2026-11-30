import test from 'node:test';
import assert from 'node:assert/strict';
import {selectName, typeaheadIndex, typeaheadStep} from './selectA11y.ts';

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

const L = ['Haircut', 'Coloring', 'Cleaning', 'Cut'];
const step = (state, key, now, cur) => typeaheadStep(state, key, now, L, cur);
test('a repeated letter cycles through the matches instead of building "cc"', () => {
  let r = step({text: '', at: 0}, 'c', 100, 0);
  assert.equal(r.index, 1);
  r = step(r.state, 'c', 200, 1);
  assert.equal(r.index, 2);
  r = step(r.state, 'c', 300, 2);
  assert.equal(r.index, 3);
  r = step(r.state, 'c', 400, 3);
  assert.equal(r.index, 1);
});
test('a longer prefix narrows down within the pause', () => {
  let r = step({text: '', at: 0}, 'c', 100, 0);
  r = step(r.state, 'l', 200, r.index);
  assert.equal(r.index, 2);
});
test('the buffer restarts after the pause', () => {
  let r = step({text: '', at: 0}, 'c', 100, 0);
  r = step(r.state, 'h', 900, r.index);
  assert.equal(r.index, 0);
  assert.equal(r.state.text, 'h');
});
test('a letter with no match clears the buffer and keeps the position', () => {
  let r = step({text: 'c', at: 100}, 'z', 200, 1);
  assert.equal(r.index, -1);
  assert.equal(r.state.text, '');
});
test('navigation keys clear the buffer', () => {
  for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Tab']) {
    assert.equal(step({text: 'co', at: 100}, key, 150, 1).state.text, '', key);
  }
});
