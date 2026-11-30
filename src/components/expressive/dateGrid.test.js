import test from 'node:test';
import assert from 'node:assert/strict';
import {gridCellWidth, GRID_COLUMNS, CARD_MAX_WIDTH, CARD_PADDING} from './dateGrid.ts';

const rowWidth = (cardW) => Math.min(cardW, CARD_MAX_WIDTH) - CARD_PADDING * 2;

test('seven columns, and the cell is 48dp on the full 360dp card', () => {
  assert.equal(GRID_COLUMNS, 7);
  assert.equal(gridCellWidth(360), 48);
});

test('seven cells always fit the row at any card width, so the grid never wraps after six', () => {
  for (const w of [280, 300, 312, 320, 333, 340, 360, 390, 412, 600, 1024]) {
    const cell = gridCellWidth(w);
    assert.ok(cell * GRID_COLUMNS <= rowWidth(w), `7 cells overflow the row at ${w}`);
    assert.equal(Math.floor(rowWidth(w) / cell), GRID_COLUMNS, `${w} fits ${Math.floor(rowWidth(w) / cell)} per row`);
  }
});

test('the card is capped at 360dp, so a wide container gives the same cell', () => {
  assert.equal(gridCellWidth(600), gridCellWidth(360));
});

test('a card not yet measured (0 or NaN) falls back to the full width', () => {
  assert.equal(gridCellWidth(0), 48);
  assert.equal(gridCellWidth(NaN), 48);
});
