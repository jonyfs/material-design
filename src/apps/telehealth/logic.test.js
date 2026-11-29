const test = require('node:test');
const assert = require('node:assert/strict');
const {daySlots, validateIntake, canCancel, visitMinutes} = require('./logic');

test('daySlots makes 30 minute slots between 9:00 and 16:30 UTC', () => {
  const s = daySlots('2026-06-16', 'dr-1', []);
  assert.equal(s.length, 16);
  assert.equal(s[0].start, '2026-06-16T09:00:00.000Z');
  assert.equal(s[15].start, '2026-06-16T16:30:00.000Z');
});
test('daySlots marks booked starts unavailable', () => {
  const s = daySlots('2026-06-16', 'dr-1', ['2026-06-16T09:30:00.000Z']);
  assert.equal(s[1].available, false);
});
test('daySlots is deterministic per day and clinician', () => {
  assert.deepEqual(daySlots('2026-06-17', 'dr-2', []), daySlots('2026-06-17', 'dr-2', []));
});
test('daySlots leaves at least four free slots', () => {
  for (const d of ['2026-06-16', '2026-06-17', '2026-06-18']) assert.ok(daySlots(d, 'dr-1', []).filter((x) => x.available).length >= 4);
});
test('validateIntake needs a reason of 10+ characters and consent', () => {
  assert.deepEqual(validateIntake({reason: 'short', consent: true}), {reason: 'Describe the reason in at least 10 characters'});
  assert.deepEqual(validateIntake({reason: 'Follow up on my checkup', consent: false}), {consent: 'Accept the demo terms to continue'});
  assert.deepEqual(validateIntake({reason: 'Follow up on my checkup', consent: true}), {});
});
test('canCancel only for visits at least 2 hours away', () => {
  assert.equal(canCancel('2026-06-15T12:00:00.000Z', '2026-06-15T09:00:00.000Z'), true);
  assert.equal(canCancel('2026-06-15T10:00:00.000Z', '2026-06-15T09:00:00.000Z'), false);
});
test('canCancel at exactly 2 hours is allowed, 1:59 is not, 2:01 is', () => {
  const now = '2026-06-15T09:00:00.000Z';
  assert.equal(canCancel('2026-06-15T11:00:00.000Z', now), true);
  assert.equal(canCancel('2026-06-15T10:59:00.000Z', now), false);
  assert.equal(canCancel('2026-06-15T11:01:00.000Z', now), true);
});
test('visitMinutes sums selected services', () => {
  assert.equal(visitMinutes([{minutes: 20}, {minutes: 30}]), 50);
  assert.equal(visitMinutes([]), 0);
});
