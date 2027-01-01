import test from 'node:test';
import assert from 'node:assert/strict';
import {webFontStack} from './fontStack.js';

test('a family name is quoted, so a word that starts with a digit does not drop the declaration', () => {
  assert.equal(webFontStack('Source Sans 3', 'sans-serif'), '"Source Sans 3", sans-serif');
  assert.equal(webFontStack('Exo 2', 'sans-serif'), '"Exo 2", sans-serif');
});

test('a list is quoted entry by entry; quoted names, generics and functions stay as written', () => {
  assert.equal(webFontStack("'Acme Sans', Source Sans 3, system-ui", 'sans-serif'), "'Acme Sans', \"Source Sans 3\", system-ui");
  assert.equal(webFontStack('var(--brand), Acme', 'sans-serif'), 'var(--brand), "Acme", sans-serif');
});

test('a generic is last, and is added only when the list ends without one', () => {
  assert.equal(webFontStack('Roboto, system-ui, sans-serif', 'sans-serif'), '"Roboto", system-ui, sans-serif');
  assert.equal(webFontStack('Acme Mono', 'ui-monospace, monospace'), '"Acme Mono", ui-monospace, monospace');
  assert.equal(webFontStack(undefined, 'sans-serif'), 'sans-serif');
});
