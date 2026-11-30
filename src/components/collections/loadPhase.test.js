import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPhase, untilSlow, loadAnnouncement, DEFAULT_SLOW_AFTER_MS} from './loadPhase.js';

test('loading turns slow at slowAfterMs, not before', () => {
  assert.equal(loadPhase('loading', 0, 5000), 'loading');
  assert.equal(loadPhase('loading', 4999, 5000), 'loading');
  assert.equal(loadPhase('loading', 5000, 5000), 'slow');
  assert.equal(loadPhase('loading', 60000, 5000), 'slow');
});
test('error and ready never turn slow', () => {
  assert.equal(loadPhase('error', 99999, 1), 'error');
  assert.equal(loadPhase('ready', 99999, 1), 'ready');
});
test('a slowAfterMs that is not a positive number disables the slow phase', () => {
  for (const off of [0, -1, NaN, Infinity]) assert.equal(loadPhase('loading', 99999, off), 'loading');
  assert.equal(loadPhase('loading', DEFAULT_SLOW_AFTER_MS, undefined), 'slow');
});
test('untilSlow counts down and stops when it cannot happen', () => {
  assert.equal(untilSlow('loading', 0, 5000), 5000);
  assert.equal(untilSlow('loading', 3000, 5000), 2000);
  assert.equal(untilSlow('loading', 9000, 5000), 0);
  assert.equal(untilSlow('error', 0, 5000), null);
  assert.equal(untilSlow('ready', 0, 5000), null);
  assert.equal(untilSlow('loading', 0, 0), null);
});
test('announcements: English defaults, overridable, ready is silent', () => {
  assert.equal(loadAnnouncement('loading'), 'Loading');
  assert.match(loadAnnouncement('slow'), /longer than usual/);
  assert.match(loadAnnouncement('error'), /Could not load/);
  assert.equal(loadAnnouncement('ready'), '');
  assert.equal(loadAnnouncement('ready', {ready: 'Loaded'}), 'Loaded');
  assert.equal(loadAnnouncement('loading', {loading: 'Carregando'}), 'Carregando');
});
