import test from 'node:test';
import assert from 'node:assert/strict';
import {keylines, revealState} from './carouselKeylines.js';

const G = 8;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const onScreen = (state, width) => state.filter((s) => s.x > -0.001 && s.x + s.width < width + 0.001);
const CASES = [[5, 320], [8, 360], [12, 900], [3, 700], [2, 320], [5, 600]];

test('every state fills the viewport with large, medium and small items and no holes', () => {
  for (const [count, width] of CASES) {
    const k = keylines(count, width);
    for (const state of k.states) {
      for (let i = 1; i < count; i++) close(state[i].x, state[i - 1].x + state[i - 1].width + G);
      const shown = onScreen(state, width);
      close(shown[0].x, 0);
      close(shown.at(-1).x + shown.at(-1).width, width);
    }
    assert.ok(k.large > k.medium && k.medium > k.small, `${count}/${width}`);
  }
});

test('a phone width shows one large, one medium and one small item', () => {
  const k = keylines(5, 360);
  assert.deepEqual(onScreen(k.states[0], 360).map((s) => s.width), [k.large, k.medium, k.small]);
  assert.equal(k.small, 56);
});

test('every item is large in the state that reveals it, including the last ones', () => {
  for (const [count, width] of CASES) {
    const k = keylines(count, width);
    let f = 0;
    for (const i of [...Array(count).keys(), ...[...Array(count).keys()].reverse()]) {
      f = revealState(k, f, i);
      close(k.states[f][i].width, k.large);
    }
  }
});

test('an item that is already large does not move the strip', () => {
  const k = keylines(12, 900);
  assert.ok(k.shown > 1);
  assert.equal(revealState(k, 2, 3), 2);
});

test('no keylines when the items fit, the width is unknown or too narrow', () => {
  assert.equal(keylines(3, 900), null);
  assert.equal(keylines(1, 100), null);
  assert.equal(keylines(5, 0), null);
  assert.equal(keylines(5, 150), null);
});
