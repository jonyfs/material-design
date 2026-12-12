const {test} = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

test('suggestWeight adds 2.5 kg when the top of the rep range is reached', () => {
  assert.deepEqual(L.suggestWeight({weightKg: 60, reps: 10}, 8), {weightKg: 62.5, change: 'up'});
});

test('suggestWeight keeps the load when the target is met but not exceeded', () => {
  assert.deepEqual(L.suggestWeight({weightKg: 60, reps: 8}, 8), {weightKg: 60, change: 'hold'});
});

test('suggestWeight cuts about 5% when reps fall more than 2 short', () => {
  assert.deepEqual(L.suggestWeight({weightKg: 60, reps: 5}, 8), {weightKg: 57, change: 'down'});
});

test('suggestWeight with no previous set asks for a starting load', () => {
  assert.deepEqual(L.suggestWeight(null, 8), {weightKg: null, change: 'start'});
});

test('countReps counts one rep per peak above the threshold, ignoring peaks closer than minGap', () => {
  // Eight sine cycles sampled 40 times each: one peak per cycle.
  const samples = Array.from({length: 320}, (_, i) => Math.sin((i / 40) * 2 * Math.PI) * 0.8 + 1);
  assert.equal(L.countReps(samples, {threshold: 1.5, minGap: 20}), 8);
});

test('countReps ignores noise below the threshold', () => {
  const samples = Array.from({length: 200}, (_, i) => (i % 2 ? 0.1 : -0.1) + 1);
  assert.equal(L.countReps(samples, {threshold: 1.5, minGap: 5}), 0);
});

test('bookClass books a free seat, waitlists a full class, and is idempotent', () => {
  const cls = {capacity: 2, booked: ['ana'], waitlist: []};
  assert.deepEqual(L.bookClass(cls, 'me').booked, ['ana', 'me']);
  const full = {capacity: 1, booked: ['ana'], waitlist: []};
  assert.deepEqual(L.bookClass(full, 'me'), {capacity: 1, booked: ['ana'], waitlist: ['me']});
  const twice = {capacity: 2, booked: ['me'], waitlist: []};
  assert.deepEqual(L.bookClass(twice, 'me'), twice);
});

test('cancelClass frees the seat and promotes the first waitlisted member', () => {
  const cls = {capacity: 1, booked: ['me'], waitlist: ['ana', 'ben']};
  assert.deepEqual(L.cancelClass(cls, 'me'), {capacity: 1, booked: ['ana'], waitlist: ['ben']});
});

test('recoveryScore is higher after more rest and lower after a busy week', () => {
  const rested = L.recoveryScore({lastSessionDay: 0, today: 3, sessionDays: [0]});
  const busy = L.recoveryScore({lastSessionDay: 3, today: 3, sessionDays: [1, 2, 3]});
  assert.ok(rested > busy, `rested ${rested} should beat busy ${busy}`);
  assert.ok(rested <= 100 && busy >= 0);
});

test('weeklyVolume sums weight times reps for every logged set', () => {
  assert.equal(L.weeklyVolume([{weightKg: 50, reps: 10}, {weightKg: 20, reps: 5}]), 600);
});

test('simulatedSetSamples produces a signal that countReps reads back as the same number of reps', () => {
  for (const reps of [3, 8, 12]) {
    const samples = L.simulatedSetSamples(reps);
    assert.equal(L.countReps(samples, {threshold: 1.5, minGap: 20}), reps);
  }
});

test('logTrackedSet records the tracked reps once and consumes them', () => {
  const s0 = {logs: {}, lastTracked: {exerciseId: 'bench', reps: 8}};
  const s1 = L.logTrackedSet(s0, 'bench', 60);
  assert.deepEqual(s1.logs.bench, [{weightKg: 60, reps: 8}]);
  assert.equal(s1.lastTracked, null);
  assert.equal(L.logTrackedSet(s1, 'bench', 60), s1);
});

test('logTrackedSet ignores a tracked set from another exercise', () => {
  const s0 = {logs: {}, lastTracked: {exerciseId: 'squat', reps: 8}};
  assert.equal(L.logTrackedSet(s0, 'bench', 60), s0);
});
