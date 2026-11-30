import test from 'node:test';
import assert from 'node:assert/strict';
import {chipSlops, CHIP_LABEL_H, CLOSE_GLYPH} from '../targetSlop.ts';
import {targetWidth, targetHeight, slopFor, slopBox} from '../targetSlop.ts';

/* These are the exact values handed to `hitSlop` on a device, where react-native-web's TouchTarget does not exist.
   Pinning them keeps a refactor of the helpers from silently shrinking a target nobody can see. */

test('close button reaches 48dp wide and 48dp tall at 1x text, touchSlop 8', () => {
  const {close} = chipSlops(60, 8, 48);
  assert.deepEqual(close, {top: 15, bottom: 15, left: 15, right: 15});
  assert.equal(targetWidth(CLOSE_GLYPH, close), 48);
  assert.equal(targetHeight(CLOSE_GLYPH, close), 48);
});
test('close button keeps 48dp wide at 2x text and grows to 96dp tall', () => {
  const {close} = chipSlops(60, 8, 96);
  assert.equal(targetWidth(CLOSE_GLYPH, close), 48);
  assert.equal(targetHeight(CLOSE_GLYPH, close), 96);
});
test('close button never reaches the centre of a short label', () => {
  for (const w of [6, 10, 16, 24, 60, 200]) {
    const {close} = chipSlops(w, 8, 48);
    /* reach into the label = left slop minus the 8dp gap; the label centre is w / 2 from its right edge */
    assert.ok(close.left - 8 < w / 2, `label ${w}: reach ${close.left - 8}`);
  }
});
test('a short label hands the missing width to the right, which the chip padding can absorb', () => {
  const {close} = chipSlops(6, 8, 48);
  assert.ok(close.left < 15);
  assert.ok(close.right > 15 && close.right <= 20);
});
test('label never reaches right (the close target starts there) and follows the text size', () => {
  const at1 = chipSlops(60, 8, 48).label;
  const at2 = chipSlops(60, 8, 96).label;
  assert.equal(at1.right, 0);
  assert.equal(at2.right, 0);
  assert.equal(targetHeight(CHIP_LABEL_H, at1), 48);
  assert.equal(targetHeight(CHIP_LABEL_H, at2), 96);
  assert.deepEqual(at1, {top: 14, bottom: 14, left: 0, right: 0});
});
test('a label narrower than 48dp is widened to the left only', () => {
  const {label} = chipSlops(30, 8, 48);
  assert.equal(label.right, 0);
  assert.equal(label.left, 8);
});
test('the plain chip body keeps the 8dp vertical slop on a device', () => {
  assert.deepEqual(slopFor(32, 48, 8), {top: 8, bottom: 8, left: 0, right: 0});
  assert.deepEqual(slopBox(48, 32, 48, {y: 8}), {top: 8, bottom: 8, left: 0, right: 0});
});
