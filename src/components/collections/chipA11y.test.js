import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chipSemantics, removeName, chipLabelProps} from './chipA11y.ts';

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

test('the chip label props are one line and the dense font cap of 2x', () => {
  const p = chipLabelProps();
  assert.equal(p.numberOfLines, 1);
  assert.equal(p.maxFontSizeMultiplier, 2);
  assert.equal(p.allowFontScaling, true);
});

test('Chip.tsx spreads the label props on every label Text, so every variant, closable or not, takes the cap', () => {
  const src = readFileSync(new URL('./Chip.tsx', import.meta.url), 'utf8');
  const texts = src.match(/<Text\b[^>]*?(?=\s|>)[\s\S]*?(?:>\s*\{label\}\s*<\/Text>)/g) ?? [];
  assert.ok(texts.length >= 2, 'expected the label Text of both chip layouts');
  for (const t of texts) assert.match(t, /^<Text \{\.\.\.chipLabelProps\(\)\}/, t.slice(0, 80));
  const labelTexts = (src.match(/<Text\b/g) ?? []).length;
  assert.equal(texts.length, labelTexts, 'every Text in Chip.tsx is a label Text that spreads chipLabelProps()');
});
