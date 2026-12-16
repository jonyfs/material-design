import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbGeometry, thumbSizeAt, PRESSED_SIZE} from './switch-motion.js';

/* The thumb now sits in a fixed 28dp box and moves with translateX and scale, so no layout property
   animates. The visual result must be the same as the old left/width spring: left = centre - size/2,
   width = size, with centre running 14 (off) to 32 (on). */
test('transform geometry reproduces the old left and width at every progress and press value', () => {
  for (const p of [0, 0.25, 0.5, 1]) {
    for (const q of [0, 0.5, 1]) {
      const {x, scale} = thumbGeometry(p, q);
      const size = thumbSizeAt(p, q);
      const centre = 14 + 18 * p;
      const visualLeft = x + 14 - 14 * scale;
      assert.ok(Math.abs(visualLeft - (centre - size / 2)) < 1e-9, `left p=${p} q=${q}`);
      assert.ok(Math.abs(PRESSED_SIZE * scale - size) < 1e-9, `width p=${p} q=${q}`);
    }
  }
});
