// The elastic nudge guard (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {nudgeFor} from './elastic-value.js';

test('nudgeFor interpolates a value that can interpolate', () => {
  let seen;
  const out = nudgeFor({interpolate: (c) => { seen = c; return 'mapped'; }});
  assert.equal(out, 'mapped');
  assert.deepEqual(seen, {inputRange: [-1, 0, 1], outputRange: [-6, 0, 6]});
});

test('nudgeFor returns 0 when the value has no interpolate', () => {
  assert.equal(nudgeFor({}), 0);
  assert.equal(nudgeFor({interpolate: 'nope'}), 0);
});
