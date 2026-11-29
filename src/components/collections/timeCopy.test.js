import test from 'node:test';
import assert from 'node:assert/strict';
import {remainingAnnouncement, elapsedAnnouncement, elapsedMark} from './timeCopy.ts';

test('remaining: singular and plural minutes', () => {
  assert.equal(remainingAnnouncement(60), '1 minute left');
  assert.equal(remainingAnnouncement(90), '1 minute left');
  assert.equal(remainingAnnouncement(120), '2 minutes left');
});
test('remaining: seconds, singular at 1, never negative', () => {
  assert.equal(remainingAnnouncement(10), '10 seconds left');
  assert.equal(remainingAnnouncement(1), '1 second left');
  assert.equal(remainingAnnouncement(-5), '0 seconds left');
});
test('elapsed: singular and plural', () => {
  assert.equal(elapsedAnnouncement(1), '1 minute elapsed');
  assert.equal(elapsedAnnouncement(5), '5 minutes elapsed');
});
test('elapsedMark rounds down to the interval', () => {
  assert.equal(elapsedMark(7, 5), 5);
  assert.equal(elapsedMark(4, 5), 0);
  assert.equal(elapsedMark(7, 0), 7);
});
