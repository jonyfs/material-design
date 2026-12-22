import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogMaxHeight, fullscreenInsets, DIALOG_MIN_MAX_HEIGHT} from './dialogSizing.ts';

test('cap is a share of the viewport, so it cannot depend on the container', () => {
  assert.equal(dialogMaxHeight(1000), 900);
});
test('cap never collapses below a usable floor on a tiny or unmeasured window', () => {
  assert.equal(dialogMaxHeight(100), DIALOG_MIN_MAX_HEIGHT);
  assert.equal(dialogMaxHeight(0), DIALOG_MIN_MAX_HEIGHT);
  assert.equal(dialogMaxHeight(NaN), DIALOG_MIN_MAX_HEIGHT);
});

test('a full-screen dialog without insets pads only its body', () => {
  assert.deepEqual(fullscreenInsets(), {surface: {paddingTop: 0, paddingLeft: 0, paddingRight: 0}, body: {padding: 24, paddingBottom: 24}});
});
test('the bottom inset goes to the body, so content scrolls behind the home indicator and ends above it', () => {
  assert.deepEqual(fullscreenInsets({top: 47, bottom: 34, left: 10}), {
    surface: {paddingTop: 47, paddingLeft: 10, paddingRight: 0},
    body: {padding: 24, paddingBottom: 58},
  });
});
