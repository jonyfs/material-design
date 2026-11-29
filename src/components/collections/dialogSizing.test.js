import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogMaxHeight, DIALOG_MIN_MAX_HEIGHT} from './dialogSizing.ts';

test('cap is a share of the viewport, so it cannot depend on the container', () => {
  assert.equal(dialogMaxHeight(1000), 900);
});
test('cap never collapses below a usable floor on a tiny or unmeasured window', () => {
  assert.equal(dialogMaxHeight(100), DIALOG_MIN_MAX_HEIGHT);
  assert.equal(dialogMaxHeight(0), DIALOG_MIN_MAX_HEIGHT);
  assert.equal(dialogMaxHeight(NaN), DIALOG_MIN_MAX_HEIGHT);
});
