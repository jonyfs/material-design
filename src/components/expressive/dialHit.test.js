import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialTickAt, dialHourAt, dialPressPoint, OUTER_12, OUTER_24, INNER_24} from './dialHit.js';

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

test('a coordinate that is not a finite number answers nothing, on both faces', () => {
  for (const bad of [undefined, NaN, Infinity]) {
    assert.equal(dialTickAt(W, bad, 28), -1);
    assert.equal(dialTickAt(W, 128, bad), -1);
    assert.equal(dialHourAt(W, bad, 24), -1);
    assert.equal(dialHourAt(W, 128, bad), -1);
  }
});

test('12-hour and minute face: an outer number answers 24px in and out to the dial edge, a 48dp target at 256', () => {
  assert.equal(dialTickAt(W, W / 2, W / 2 - R - 24), 0);
  assert.equal(dialTickAt(W, W / 2, W / 2 - R + 24), 0);
  assert.equal(dialTickAt(W, W / 2, W / 2 - R + 30), -1);
});

test('a native press uses its location and the measured width', () => {
  assert.deepEqual(dialPressPoint({locationX: 10, locationY: 20}, null, 256), {width: 256, x: 10, y: 20});
});

test('a web press (a DOM click, no location) is read from clientX/clientY and the surface box', () => {
  const surface = {getBoundingClientRect: () => ({left: 100, top: 50, width: 240})};
  assert.deepEqual(dialPressPoint({clientX: 130, clientY: 90}, surface, 256), {width: 240, x: 30, y: 40});
});

/* The dial under an ancestor's transform: a fake surface and ticks whose boxes are centred where the matrix
   [a c; b d] puts the dial's local points, around the screen point (500, 300). */
const transformed = ([a, b, c, d], width = W, radius = OUTER_12) => {
  const screen = (x, y) => [500 + a * x + c * y, 300 + b * x + d * y];
  const node = (x, y) => {
    const [cx, cy] = screen(x, y);
    return {getBoundingClientRect: () => ({left: cx - 7, top: cy - 7, width: 14, height: 14})};
  };
  const R = width * radius;
  const ticks = Array.from({length: 12}, (_, i) => node(Math.cos((i * 30 - 90) * Math.PI / 180) * R, Math.sin((i * 30 - 90) * Math.PI / 180) * R));
  const surface = {...node(0, 0), offsetWidth: width, parentElement: {querySelectorAll: () => ticks}};
  return {surface, screen};
};
const cos = (deg) => Math.cos(deg * Math.PI / 180);
const sin = (deg) => Math.sin(deg * Math.PI / 180);

test('a web press under a rotated or unevenly scaled ancestor is read in the dial\'s own coordinates', () => {
  const matrices = {
    rotate10: [cos(10), sin(10), -sin(10), cos(10)],
    rotate90: [0, 1, -1, 0],
    narrow: [0.7, 0, 0, 1],
    big: [1.5, 0, 0, 1.5],
    mirrored: [-1, 0, 0, 1],
  };
  for (const [name, m] of Object.entries(matrices)) {
    const {surface, screen} = transformed(m);
    for (let i = 0; i < 12; i++) {
      /* 20px towards the centre of the tick, inside the band */
      const r = W * OUTER_12 - 20;
      const [clientX, clientY] = screen(cos(i * 30 - 90) * r, sin(i * 30 - 90) * r);
      const p = dialPressPoint({clientX, clientY}, surface, W, OUTER_12);
      assert.equal(p.width, W, name);
      assert.equal(dialTickAt(p.width, p.x, p.y), i, `${name} tick ${i}`);
    }
  }
});

test('a dial drawn flat (no area on screen) answers no point', () => {
  const {surface} = transformed([0, 0, 0, 1]);
  const p = dialPressPoint({clientX: 500, clientY: 300}, surface, W, OUTER_12);
  assert.equal(dialTickAt(p.width, p.x, p.y), -1);
});
