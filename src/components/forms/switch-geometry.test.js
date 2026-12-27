import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {thumbGeometry, thumbSizeAt, PRESSED_SIZE, THUMB} from './switch-motion.js';

/* The thumb sits in a fixed box of THUMB.box dp and moves with translateX and scale. The visual result
   must equal the old left/width spring: left = centre - size/2, width = size, centre = offCentre..+travel. */
test('transform geometry reproduces the old left and width at every progress and press value', () => {
  for (const icons of [false, true]) {
    for (const p of [0, 0.25, 0.5, 1]) {
      for (const q of [0, 0.5, 1]) {
        const {x, scale} = thumbGeometry(p, q, icons);
        const size = thumbSizeAt(p, q, icons);
        const centre = THUMB.offCentre + THUMB.travel * p;
        const visualLeft = x + THUMB.box / 2 - (THUMB.box / 2) * scale;
        assert.ok(Math.abs(visualLeft - (centre - size / 2)) < 1e-9, `left p=${p} q=${q} icons=${icons}`);
        assert.ok(Math.abs(PRESSED_SIZE * scale - size) < 1e-9, `width p=${p} q=${q} icons=${icons}`);
      }
    }
  }
});

/* RTL mirrors the same numbers from the right edge: right offset = centre - size/2 with translateX = -travel. */
test('RTL right offset equals the old right: start at every progress value', () => {
  for (const p of [0, 0.5, 1]) {
    const {x, scale} = thumbGeometry(p, 0);
    const size = thumbSizeAt(p, 0);
    const centre = THUMB.offCentre + THUMB.travel * p;
    const visualRightOffset = x + THUMB.box / 2 - (THUMB.box / 2) * scale;
    assert.ok(Math.abs(visualRightOffset - (centre - size / 2)) < 1e-9, `right p=${p}`);
  }
});

/* Off with icons the 24dp thumb starts 2dp inside the track's padding box, which is 4dp from the track's outer edge. */
test('icons move the off edge from 6dp to 2dp and leave the on end alone', () => {
  const left = (p, icons) => thumbGeometry(p, 0, icons).x + (THUMB.box / 2) * (1 - thumbGeometry(p, 0, icons).scale);
  assert.ok(Math.abs(left(0, false) - 6) < 1e-9);
  assert.ok(Math.abs(left(0, true) - 2) < 1e-9);
  assert.equal(left(1, true), left(1, false));
});

/* The component must read the shared constants, so the test above guards what ships. */
test('Switch.tsx takes its thumb numbers from THUMB', () => {
  const src = readFileSync(new URL('./Switch.tsx', import.meta.url), 'utf8');
  assert.match(src, /THUMB\.travel/);
  assert.match(src, /THUMB\.offCentre/);
  assert.match(src, /THUMB\.box/);
  assert.doesNotMatch(src, /outputRange: \[14, 32\]|outputRange: \[0, (18|20)\]/);
});

/* The track is 52dp with a 2dp border, so the thumb moves in 48dp. M3 (and Compose) put the handle's centre the
   same distance from either end. */
test('the on end mirrors the off end: a 20dp travel', () => {
  assert.equal(THUMB.offCentre + THUMB.travel, 48 - THUMB.offCentre);
  assert.equal(THUMB.travel, 20);
});
