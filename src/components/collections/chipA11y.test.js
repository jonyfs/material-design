import test from 'node:test';
import assert from 'node:assert/strict';
import {chipSemantics, removeName} from './chipA11y.ts';

test('a filter chip always publishes its toggle state, selected or not', () => {
  assert.deepEqual(chipSemantics('filter', true, false), {state: {selected: true, disabled: false}, pressed: true});
  assert.deepEqual(chipSemantics('filter', false, false), {state: {selected: false, disabled: false}, pressed: false});
});
test('other variants publish selected only when drawn selected, and never aria-pressed', () => {
  assert.equal(chipSemantics('assist', true, false).state.selected, true);
  assert.equal(chipSemantics('assist', true, false).pressed, undefined);
  assert.equal(chipSemantics('input', false, false).state.selected, undefined);
});
test('disabled is carried through', () => {
  assert.equal(chipSemantics('filter', false, true).state.disabled, true);
});
test('the remove name defaults to the English "Remove <label>"', () => {
  assert.equal(removeName('jane@example.com'), 'Remove jane@example.com');
  assert.equal(removeName('x', ''), 'Remove x');
});
test('the remove name is overridable by a string or by a function of the label', () => {
  assert.equal(removeName('Jane', 'Delete recipient'), 'Delete recipient');
  assert.equal(removeName('Jane', (l) => `${l}: dismiss`), 'Jane: dismiss');
});
