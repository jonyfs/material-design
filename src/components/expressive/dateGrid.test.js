import test from 'node:test';
import assert from 'node:assert/strict';
import {CELL_BASIS, GRID_COLUMNS} from './dateGrid.ts';

const share = parseFloat(CELL_BASIS);

test('a cell is a percentage of its row, so it needs no measuring', () => {
  assert.match(CELL_BASIS, /^\d+(\.\d+)?%$/);
  assert.equal(GRID_COLUMNS, 7);
});

test('seven cells fit in a row and an eighth does not, so the grid wraps after seven', () => {
  assert.ok(share * GRID_COLUMNS <= 100, `7 cells are ${share * GRID_COLUMNS}% of the row`);
  assert.ok(share * (GRID_COLUMNS + 1) > 100, 'an eighth cell would also fit');
});

test('at any row width seven cells stay inside it, with at most a pixel to spare', () => {
  for (const row of [168, 296, 312, 336, 348, 400]) {
    const used = (row * share * GRID_COLUMNS) / 100;
    assert.ok(used <= row, `overflow at ${row}`);
    assert.ok(row - used < 1, `gap of ${row - used}px at ${row}`);
  }
});
