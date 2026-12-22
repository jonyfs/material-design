import test from 'node:test';
import assert from 'node:assert/strict';
import {restSizes, thumbSizeAt} from './switch-motion.js';

test('the pressed thumb is 28dp from off and from on (M3), 16 and 24 at rest', () => {
  assert.equal(thumbSizeAt(0, 0), 16);
  assert.equal(thumbSizeAt(1, 0), 24);
  assert.equal(thumbSizeAt(0, 1), 28);
  assert.equal(thumbSizeAt(1, 1), 28);
  assert.equal(thumbSizeAt(0, 0.5), 22);
});

test('with icons the thumb rests at 24dp on both ends (M3 with-icon handle) and still presses to 28dp', () => {
  assert.equal(thumbSizeAt(0, 0, true), 24);
  assert.equal(thumbSizeAt(0.5, 0, true), 24);
  assert.equal(thumbSizeAt(1, 0, true), 24);
  assert.equal(thumbSizeAt(0, 1, true), 28);
  assert.equal(thumbSizeAt(1, 1, true), 28);
  assert.equal(thumbSizeAt(0, 0.5, true), 26);
});

test('restSizes is the off and on size the component interpolates between', () => {
  assert.deepEqual(restSizes(false), [16, 24]);
  assert.deepEqual(restSizes(true), [24, 24]);
});
