import test from 'node:test';
import assert from 'node:assert/strict';
import {pageWindow, numberedRowWidth, numberedRowFits} from './paginationWindow.ts';

test('window has constant length for large sets', () => {
  for (const p of [1, 2, 4, 10, 17, 19, 20]) assert.equal(pageWindow(p, 20).length, 7, 'page ' + p);
});
test('small sets list every page', () => {
  assert.deepEqual(pageWindow(2, 5), [1, 2, 3, 4, 5]);
});
test('first and last always present, gaps are markers', () => {
  const w = pageWindow(10, 20);
  assert.equal(w[0], 1);
  assert.equal(w.at(-1), 20);
  assert.equal(w.filter((x) => x === 'gap').length, 2);
});
test('the numbered row does not fit a 360dp phone, so the control must fall back', () => {
  assert.equal(numberedRowFits(360, 10, 20), false);
  assert.equal(numberedRowFits(480, 10, 20), true);
});
test('unknown width fits (first render)', () => {
  assert.equal(numberedRowFits(undefined, 10, 20), true);
});
test('width counts 48dp arrows, 48dp buttons and 24dp gaps', () => {
  assert.equal(numberedRowWidth(10, 20), 96 + 5 * 48 + 2 * 24);
});
