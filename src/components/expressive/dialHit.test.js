import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialTickAt, dialHourAt, OUTER_24, INNER_24} from './dialHit.js';

/* The dial is `width` wide. Tick i (0..11) sits at angle i*30 - 90 degrees, at radius 39.0625% of the width. */
const W = 256;
const R = W * 0.390625;
const at = (i, w = W) => {
  const a = (i * 30 - 90) * Math.PI / 180;
  return [w / 2 + Math.cos(a) * w * 0.390625, w / 2 + Math.sin(a) * w * 0.390625];
};

test('a press on each tick centre answers that tick', () => {
  for (let i = 0; i < 12; i++) {
    const [x, y] = at(i);
    assert.equal(dialTickAt(W, x, y), i);
  }
});

test('a press at the dial centre answers no tick (it must not change the value)', () => {
  assert.equal(dialTickAt(W, W / 2, W / 2), -1);
  assert.equal(dialTickAt(200, 100, 100), -1);
});

test('a press just off a tick, inside the ring band, answers the nearest tick', () => {
  const [x, y] = at(4);
  assert.equal(dialTickAt(W, x + 6, y - 6), 4);
});

test('a press far outside the ring band answers no tick', () => {
  assert.equal(dialTickAt(W, W / 2, W / 2 - R - 60), -1);
});

test('no width measured yet answers no tick', () => {
  assert.equal(dialTickAt(0, 10, 10), -1);
});

/* The 24-hour face: 00-11 on the outer ring, 12-23 on the inner ring, both starting at 12 o'clock. */
const at24 = (h, w = W) => {
  const a = ((h % 12) * 30 - 90) * Math.PI / 180;
  const r = w * (h < 12 ? OUTER_24 : INNER_24);
  return [w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r];
};

test('24-hour face: a press on each number answers that hour, on both rings, at wide and narrow widths', () => {
  for (const w of [256, 240]) {
    for (let h = 0; h < 24; h++) assert.equal(dialHourAt(w, ...at24(h, w)), h);
  }
});

test('24-hour face: the centre, outside the dial and an unmeasured dial answer no hour', () => {
  assert.equal(dialHourAt(W, W / 2, W / 2), -1);
  assert.equal(dialHourAt(W, W / 2, W / 2 - 30), -1);
  assert.equal(dialHourAt(W, W / 2, W / 2 - W * OUTER_24 - 30), -1);
  assert.equal(dialHourAt(0, 10, 10), -1);
});

test('24-hour face: an outer number answers 23px out to the dial edge and 23px in, a 48dp target at 256', () => {
  const R = W * OUTER_24;
  assert.equal(dialHourAt(W, W / 2, W / 2 - R - 23), 0);
  assert.equal(dialHourAt(W, W / 2, W / 2 - R + 23), 0);
});
