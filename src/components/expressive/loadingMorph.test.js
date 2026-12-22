import test from 'node:test';
import assert from 'node:assert/strict';
import {MORPH_MS, STEP_MS, morphAt, startMorph} from './loadingMorph.ts';

const linear = (t) => t;

test('morphAt: moves for MORPH_MS, then holds the reached shape until the step ends', () => {
  assert.deepEqual(morphAt(0, 5, linear), {step: 0, t: 0, hold: 0});
  assert.deepEqual(morphAt(MORPH_MS / 2, 5, linear), {step: 0, t: 0.5, hold: 0});
  assert.deepEqual(morphAt(MORPH_MS, 5, linear), {step: 0, t: 1, hold: STEP_MS - MORPH_MS});
  assert.deepEqual(morphAt(STEP_MS - 10, 5, linear), {step: 0, t: 1, hold: 10});
  assert.ok(STEP_MS - MORPH_MS >= 200, 'the hold is long enough to read the shape');
});

test('morphAt: steps through the sequence and starts over', () => {
  assert.equal(morphAt(STEP_MS, 5, linear).step, 1);
  assert.equal(morphAt(STEP_MS * 4, 5, linear).step, 4);
  assert.equal(morphAt(STEP_MS * 5, 5, linear).step, 0);
});

test('morphAt: the easing shapes the morph', () => {
  assert.equal(morphAt(MORPH_MS / 2, 5, (t) => t * t).t, 0.25);
});

/** A clock with frames 16ms apart and timers, run by hand. */
function fakeHost() {
  let now = 0;
  let id = 0;
  const jobs = new Map();
  const host = {
    now: () => now,
    requestAnimationFrame: (run) => { jobs.set(++id, {at: now + 16, run, kind: 'frame'}); return id; },
    cancelAnimationFrame: (i) => jobs.delete(i),
    setTimeout: (run, ms) => { jobs.set(++id, {at: now + ms, run, kind: 'timer'}); return id; },
    clearTimeout: (i) => jobs.delete(i),
  };
  const until = (end) => {
    const ran = {frame: 0, timer: 0};
    for (;;) {
      const next = [...jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      jobs.delete(next[0]);
      now = next[1].at;
      ran[next[1].kind] += 1;
      next[1].run();
    }
    now = end;
    return ran;
  };
  return {host, until, pending: () => jobs.size};
}

test('startMorph: draws on every frame of a morph and asks for no frame during the hold', () => {
  const {host, until} = fakeHost();
  const drawn = [];
  const stop = startMorph(5, linear, (step, t) => drawn.push([step, t]), host);
  const morph = until(MORPH_MS + 16);
  assert.ok(morph.frame >= 24, `${morph.frame} frames`);
  assert.deepEqual(drawn.at(-1), [0, 1]);
  const held = until(STEP_MS - 1);
  assert.deepEqual(held, {frame: 0, timer: 0});
  until(STEP_MS + 100);
  assert.equal(drawn.at(-1)[0], 1, 'the next morph has begun');
  stop();
});

test('startMorph: stop leaves nothing scheduled, in a morph and in a hold', () => {
  for (const at of [100, MORPH_MS + 50]) {
    const {host, until, pending} = fakeHost();
    let draws = 0;
    const stop = startMorph(5, linear, () => { draws += 1; }, host);
    until(at);
    assert.equal(pending(), 1);
    stop();
    assert.equal(pending(), 0);
    const before = draws;
    until(5000);
    assert.equal(draws, before);
  }
});
