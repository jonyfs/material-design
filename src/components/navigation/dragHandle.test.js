import test from 'node:test';
import assert from 'node:assert/strict';
import {dragValue, splitterKey} from './dragHandle.js';

test('dragging toward the end grows the pane in LTR', () => {
  assert.equal(dragValue(300, 40, false, 200, 500), 340);
  assert.equal(dragValue(300, -40, false, 200, 500), 260);
});

test('RTL flips the drag direction: the end edge is on the left', () => {
  assert.equal(dragValue(300, 40, true, 200, 500), 260);
  assert.equal(dragValue(300, -40, true, 200, 500), 340);
});

test('drag clamps to the range', () => {
  assert.equal(dragValue(300, 1000, false, 200, 500), 500);
  assert.equal(dragValue(300, -1000, false, 200, 500), 200);
});

test('splitter keys: arrows resize by step, Home and End jump, RTL mirrors left/right', () => {
  assert.equal(splitterKey('ArrowRight', 300, 200, 500, 10, false), 310);
  assert.equal(splitterKey('ArrowLeft', 300, 200, 500, 10, false), 290);
  assert.equal(splitterKey('ArrowRight', 300, 200, 500, 10, true), 290);
  assert.equal(splitterKey('ArrowLeft', 300, 200, 500, 10, true), 310);
  assert.equal(splitterKey('Home', 300, 200, 500, 10, false), 200);
  assert.equal(splitterKey('End', 300, 200, 500, 10, false), 500);
  assert.equal(splitterKey('ArrowRight', 500, 200, 500, 10, false), 500);
  assert.equal(splitterKey('Enter', 300, 200, 500, 10, false), null);
});
