import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FIT_ROLES, fitLadder, pickRole} from './fitRole.js';

test('picks the largest role that fits', () => {
  assert.deepEqual(pickRole([300, 240, 180, 120], 400), {index: 0, truncate: false});
  assert.deepEqual(pickRole([300, 240, 180, 120], 250), {index: 1, truncate: false});
  assert.deepEqual(pickRole([300, 240, 180, 120], 120), {index: 3, truncate: false});
});
test('an exact fit is not cut, and sub-pixel noise is tolerated', () => {
  assert.deepEqual(pickRole([300, 200], 300), {index: 0, truncate: false});
  assert.deepEqual(pickRole([300.4, 200], 300), {index: 0, truncate: false});
  assert.deepEqual(pickRole([301, 200], 300), {index: 1, truncate: false});
});
test('nothing fits: the last role is used and the text truncates', () => {
  assert.deepEqual(pickRole([300, 240, 180], 100), {index: 2, truncate: true});
});
test('undecided until the width is known and every larger role is measured', () => {
  assert.equal(pickRole([300, 200], 0), null);
  assert.equal(pickRole([300, 200], undefined), null);
  assert.equal(pickRole([], 300), null);
  assert.equal(pickRole([300, undefined], 250), null);
  assert.deepEqual(pickRole([200, undefined], 250), {index: 0, truncate: false});
});
test('a single role either fits or truncates', () => {
  assert.deepEqual(pickRole([100], 200), {index: 0, truncate: false});
  assert.deepEqual(pickRole([100], 50), {index: 0, truncate: true});
});
test('ladder stops at minRole, inclusive', () => {
  const roles = ['displaySmall', 'headlineLarge', 'headlineMedium', 'titleLarge'];
  assert.deepEqual(fitLadder(roles, 'headlineMedium'), roles.slice(0, 3));
  assert.deepEqual(fitLadder(roles, 'displaySmall'), ['displaySmall']);
  assert.deepEqual(fitLadder(roles), roles);
  assert.deepEqual(fitLadder(roles, 'nope'), roles);
});
test('an empty ladder falls back to the defaults', () => {
  assert.deepEqual(fitLadder([]), [...DEFAULT_FIT_ROLES]);
  assert.deepEqual(fitLadder(undefined, 'headlineLarge'), DEFAULT_FIT_ROLES.slice(0, 2));
});
