// Circle pack layout, pulled out of CirclePackChart so the component can memoise it (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {packCircles} from './packCircles.js';

test('packCircles places every node inside the box without overlap, largest first', () => {
  const nodes = [{value: 10}, {value: 10}, {value: 4}, {value: 1}, {value: 30}];
  const out = packCircles(nodes, 200);
  assert.equal(out.length, nodes.length);
  for (const p of out) {
    assert.ok(p.x - p.r >= 0 && p.x + p.r <= 200 && p.y - p.r >= 0 && p.y + p.r <= 200);
  }
  for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) {
    const [p, q] = [out[a], out[b]];
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= p.r + q.r, `circles ${a} and ${b} overlap`);
  }
  // i is the index in the value-sorted order; the largest sits at the centre
  assert.deepEqual([out[0].x, out[0].y], [100, 100]);
  assert.ok(out[0].r > out[1].r);
});

test('packCircles keeps areas proportional to values', () => {
  const out = packCircles([{value: 4}, {value: 1}], 200);
  assert.ok(Math.abs((out[0].r / out[1].r) ** 2 - 4) < 1e-9);
});

test('packCircles is deterministic and handles no nodes', () => {
  const nodes = [{value: 3}, {value: 2}, {value: 2}, {value: 1}];
  assert.deepEqual(packCircles(nodes, 160), packCircles(nodes, 160));
  assert.deepEqual(packCircles([], 160), []);
});
