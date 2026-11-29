import test from 'node:test';
import assert from 'node:assert/strict';
import {swipeOffset, swipeSettle} from './swipeCore.ts';

test('LTR: dragging left reveals, offset clamps to [-reveal, 0]', () => {
  assert.equal(swipeOffset(-30, false, 72, false), -30);
  assert.equal(swipeOffset(-200, false, 72, false), -72);
  assert.equal(swipeOffset(40, false, 72, false), 0);
  assert.equal(swipeOffset(20, true, 72, false), -52);
});
test('RTL: dragging right reveals, offset clamps to [0, reveal]', () => {
  assert.equal(swipeOffset(30, false, 72, true), 30);
  assert.equal(swipeOffset(200, false, 72, true), 72);
  assert.equal(swipeOffset(-40, false, 72, true), 0);
  assert.equal(swipeOffset(-20, true, 72, true), 52);
});
test('settle: opens past half the reveal, in the direction of the mode', () => {
  assert.equal(swipeSettle(-50, false, 72, false), -72);
  assert.equal(swipeSettle(-20, false, 72, false), 0);
  assert.equal(swipeSettle(50, false, 72, true), 72);
  assert.equal(swipeSettle(20, false, 72, true), 0);
  assert.equal(swipeSettle(10, true, 72, false), -72);
  assert.equal(swipeSettle(-10, true, 72, true), 72);
});
test('settle never returns -0', () => {
  assert.ok(Object.is(swipeSettle(0, false, 72, false), 0));
  assert.ok(Object.is(swipeSettle(0, false, 72, true), 0));
});
