import test from 'node:test';
import assert from 'node:assert/strict';
import {snaps} from './motionPolicy.js';

test('reduced motion snaps spatial motion and keeps effects', () => {
  assert.equal(snaps('spatial', true), true);
  assert.equal(snaps('effects', true), false);
});

test('with motion allowed nothing snaps', () => {
  assert.equal(snaps('spatial', false), false);
  assert.equal(snaps('effects', false), false);
});
