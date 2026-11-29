// Chart text helpers: tick formatting, label thinning and truncation (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {formatTick, thinLabels, truncateLabel, tickLabelWidth, placeLabels} from './chartText.js';

test('formatTick keeps small numbers plain and compacts large ones', () => {
  assert.equal(formatTick(0), '0');
  assert.equal(formatTick(25), '25');
  assert.equal(formatTick(2.5), '2.5');
  assert.equal(formatTick(1200), '1.2k');
  assert.equal(formatTick(15000), '15k');
  assert.equal(formatTick(2500000), '2.5M');
  assert.equal(formatTick(-1200), '-1.2k');
});

test('formatTick never prints float noise', () => {
  assert.equal(formatTick(0.1 + 0.2), '0.3');
  assert.equal(formatTick(1.0000000001), '1');
});

test('formatTick appends a short unit', () => {
  assert.equal(formatTick(40, {unit: '%'}), '40%');
  assert.equal(formatTick(40, {unit: 'k'}), '40k');
  assert.equal(formatTick(1200, {unit: '%'}), '1.2k%');
});

test('thinLabels shows every label when they fit', () => {
  assert.deepEqual(thinLabels(['Q1', 'Q2', 'Q3', 'Q4'], 400, 7), [0, 1, 2, 3]);
});

test('thinLabels drops labels evenly, always keeping first and last', () => {
  const labels = Array.from({length: 30}, (_, i) => 'Day ' + (i + 1));
  const idx = thinLabels(labels, 300, 6);
  assert.equal(idx[0], 0);
  assert.equal(idx[idx.length - 1], 29);
  assert.ok(idx.length < 30 && idx.length >= 2);
  // the room each kept label gets, measured by the smallest gap between neighbours
  const minGap = Math.min(...idx.slice(1).map((v, i) => v - idx[i]));
  const slotPx = (300 / 29) * minGap;
  assert.ok(slotPx >= 'Day 30'.length * 6, 'kept labels do not overlap');
});

test('thinLabels handles empty, single and zero width', () => {
  assert.deepEqual(thinLabels([], 300, 6), []);
  assert.deepEqual(thinLabels(['Only'], 300, 6), [0]);
  assert.deepEqual(thinLabels(['a', 'b', 'c'], 0, 6), [0, 2]);
});

test('truncateLabel shortens with an ellipsis and keeps short text', () => {
  assert.equal(truncateLabel('Short', 10), 'Short');
  assert.equal(truncateLabel('Customer acquisition cost', 12), 'Customer ac…');
  assert.equal(truncateLabel('abc', 0), '');
  assert.equal(truncateLabel('abc', 1), '…');
});

test('tickLabelWidth sizes the gutter to the widest formatted tick', () => {
  assert.equal(tickLabelWidth(['0', '25', '50'], 6), 12 + 12);
  assert.equal(tickLabelWidth(['0', '1.2k', '10k'], 6), 24 + 12);
  assert.equal(tickLabelWidth([], 6), 12);
});

test('placeLabels clamps boxes inside the container', () => {
  const out = placeLabels([2, 298], 84, 300);
  assert.equal(out[0].left, 0);
  assert.equal(out[1].left, 216);
});

test('placeLabels drops a box that would touch its neighbour in the same lane', () => {
  // lanes alternate: 0 and 2 share a lane, 1 and 3 share the other
  const out = placeLabels([40, 60, 70, 200], 84, 400);
  assert.deepEqual(out.map(o => o.show), [true, true, false, true]);
});

test('placeLabels keeps everything when there is room', () => {
  const out = placeLabels([50, 150, 250, 350], 84, 400);
  assert.ok(out.every(o => o.show));
});
