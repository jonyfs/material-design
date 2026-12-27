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

import {timelineItemLabel, countdownLive} from './timeCopy.ts';

test('timeline label: English defaults, current reads "in progress"', () => {
  assert.equal(timelineItemLabel({time: '09:00', title: 'Packed', status: 'done'}), '09:00, Packed, done');
  assert.equal(timelineItemLabel({title: 'Out', status: 'current'}), 'Out, in progress');
  assert.equal(timelineItemLabel({title: 'Failed', status: 'error'}), 'Failed, error');
  assert.equal(timelineItemLabel({title: 'Next', status: 'upcoming'}), 'Next, upcoming');
  assert.equal(timelineItemLabel({title: 'No status'}), 'No status, done');
});
test('timeline label: labels override words; an explicit blank drops the word', () => {
  assert.equal(timelineItemLabel({title: 'Saiu', status: 'current'}, {inProgress: 'em andamento'}), 'Saiu, em andamento');
  assert.equal(timelineItemLabel({title: 'Ok', status: 'done'}, {done: ''}), 'Ok');
  assert.equal(timelineItemLabel({title: 'Ok', status: 'error'}, {done: 'x'}), 'Ok, error');
});
test('countdown live: mark text while running, time up at zero, overridable', () => {
  const announce = (m) => m + ' left';
  assert.equal(countdownLive(30, 60, announce), '60 left');
  assert.equal(countdownLive(300, undefined, announce), '');
  assert.equal(countdownLive(0, 10, announce), 'Time is up');
  assert.equal(countdownLive(0, 10, announce, {timeUp: 'Tempo esgotado'}), 'Tempo esgotado');
});

import {elapsedClock, validStart} from './timeCopy.ts';
test('elapsed clock: an unusable start falls back to 0:00 instead of NaN or an epoch-sized number', () => {
  const now = 1_700_000_000_000;
  for (const bad of [NaN, undefined, 0, -5, Infinity]) assert.equal(elapsedClock(now, bad), '0:00');
  assert.equal(elapsedClock(NaN, 1000), '0:00');
});
test('validStart: only a finite positive timestamp counts', () => {
  assert.equal(validStart(1000), true);
  for (const bad of [NaN, 0, -1, Infinity, undefined, null, '2026']) assert.equal(validStart(bad), false);
});
test('elapsed clock with a fixed clock: m:ss counting up, floored, never negative', () => {
  const since = 1_000_000;
  assert.equal(elapsedClock(since, since), '0:00');
  assert.equal(elapsedClock(since + 999, since), '0:00');
  assert.equal(elapsedClock(since + 1000, since), '0:01');
  assert.equal(elapsedClock(since + 65_000, since), '1:05');
  assert.equal(elapsedClock(since + 3_600_000, since), '60:00');
  assert.equal(elapsedClock(since - 5000, since), '0:00');
});

import {countdownLabels} from './timeCopy.ts';

test('countdownLabels keeps the English default for each label that is not given', () => {
  const L = countdownLabels({timeLeft: 'Restant', elapsed: undefined});
  assert.equal(L.timeLeft, 'Restant');
  assert.equal(L.timeUp, 'Time is up');
  assert.equal(L.elapsed(1), '1 minute elapsed');
  assert.equal(L.elapsed(5), '5 minutes elapsed');
  assert.equal(countdownLabels().timeLeft, 'Time left');
});
