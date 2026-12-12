import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialTickAt} from './dialHit.js';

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
