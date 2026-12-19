// Hexagonal binning (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {hexBins} from './hexbin.js';

const box = {radius: 11, width: 203, height: 157};
const dx = box.radius * Math.sqrt(3);
// A dense grid of positions that reaches every edge and corner of the box.
const grid = [];
for (let x = 0; x <= box.width; x += 3) for (let y = 0; y <= box.height; y += 3) grid.push({px: x, py: y});
for (const px of [0, box.width]) for (const py of [0, box.height]) grid.push({px, py});

test('every point is counted once', () => {
  const cells = hexBins(grid, box);
  assert.equal(cells.reduce((s, c) => s + c.n, 0), grid.length);
});

test('every cell is drawn whole inside the box', () => {
  for (const c of hexBins(grid, box)) {
    assert.ok(c.cx - dx / 2 >= -1e-9 && c.cx + dx / 2 <= box.width + 1e-9, `cx ${c.cx}`);
    assert.ok(c.cy - box.radius >= -1e-9 && c.cy + box.radius <= box.height + 1e-9, `cy ${c.cy}`);
  }
});

test('no two cells overlap: centres are at least one cell width apart', () => {
  const cells = hexBins(grid, box);
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
    const a = cells[i], b = cells[j];
    const d = Math.hypot(a.cx - b.cx, a.cy - b.cy);
    assert.ok(d >= dx - 1e-6, `cells at (${a.cx.toFixed(1)}, ${a.cy.toFixed(1)}) and (${b.cx.toFixed(1)}, ${b.cy.toFixed(1)}) are ${d.toFixed(1)} apart`);
  }
});

test('a point lands in a cell near it', () => {
  for (const p of grid) {
    const cells = hexBins([p], box);
    assert.equal(cells.length, 1);
    const c = cells[0];
    assert.ok(Math.hypot(c.cx - p.px, c.cy - p.py) <= dx * 1.5, `point (${p.px}, ${p.py}) went to (${c.cx}, ${c.cy})`);
  }
});

test('no points, no cells', () => {
  assert.deepEqual(hexBins([], box), []);
});

test('an inside point goes to the hexagon that contains it: the nearest centre, not a rectangular nearest', () => {
  // Every lattice centre of the box; the hexagon around a centre is exactly the set of points nearest to it.
  const dy = box.radius * 1.5, centres = [];
  for (let row = 0; box.radius + row * dy + box.radius <= box.height + 1e-9; row++) {
    const x0 = dx / 2 + (row % 2 ? dx / 2 : 0);
    for (let col = 0; x0 + col * dx + dx / 2 <= box.width + 1e-9; col++) centres.push([x0 + col * dx, box.radius + row * dy]);
  }
  const nearest = (p) => Math.min(...centres.map(([x, y]) => Math.hypot(x - p.px, y - p.py)));
  // Inside points only: past the last whole cell an edge point is clamped on purpose.
  const inside = [];
  for (let x = dx; x <= box.width - dx; x += 1.7) for (let y = 2 * box.radius; y <= box.height - 2 * box.radius; y += 1.3) inside.push({px: x, py: y});
  for (const p of inside) {
    const [c] = hexBins([p], box);
    const d = Math.hypot(c.cx - p.px, c.cy - p.py);
    assert.ok(d <= nearest(p) + 1e-6, `point (${p.px.toFixed(1)}, ${p.py.toFixed(1)}) went to a centre ${d.toFixed(2)} away; the nearest is ${nearest(p).toFixed(2)}`);
  }
});
