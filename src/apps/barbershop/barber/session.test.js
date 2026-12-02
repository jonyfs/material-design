const test = require('node:test');
const assert = require('node:assert');
const s = require('./session');

const appt = (id, status, startMs) => ({id, status, startMs, endMs: startMs + 30 * 60000});

test('check-in moves a confirmed visit to in_service and records one undo step', () => {
  let st = s.initial();
  st = s.apply(st, {type: 'checkIn', id: 'a1', from: 'confirmed'});
  assert.strictEqual(s.statusOf(st, appt('a1', 'confirmed', 0)), 'in_service');
  assert.strictEqual(st.undo.length, 1);
});

test('no-show moves a confirmed visit to no_show and undo restores the engine status', () => {
  let st = s.initial();
  st = s.apply(st, {type: 'noShow', id: 'a2', from: 'confirmed'});
  assert.strictEqual(s.statusOf(st, appt('a2', 'confirmed', 0)), 'no_show');
  st = s.undo(st);
  assert.strictEqual(s.statusOf(st, appt('a2', 'confirmed', 0)), 'confirmed');
  assert.strictEqual(st.undo.length, 0);
});

test('undo on an empty stack is a no-op', () => {
  const st = s.initial();
  assert.strictEqual(s.undo(st), st);
});

test('a transition the engine forbids is refused and changes nothing', () => {
  const st = s.initial();
  const next = s.apply(st, {type: 'checkIn', id: 'a3', from: 'done'});
  assert.strictEqual(next, st);
});

test('the dataset row is never mutated', () => {
  const frozen = Object.freeze(appt('a4', 'confirmed', 0));
  const st = s.apply(s.initial(), {type: 'checkIn', id: 'a4', from: 'confirmed'});
  assert.strictEqual(s.statusOf(st, frozen), 'in_service');
  assert.strictEqual(frozen.status, 'confirmed');
});

test('timeline rows are sorted by start and carry the effective status', () => {
  const st = s.apply(s.initial(), {type: 'noShow', id: 'b', from: 'confirmed'});
  const rows = s.timeline([appt('c', 'confirmed', 3 * 3600000), appt('b', 'confirmed', 3600000)], st);
  assert.deepStrictEqual(rows.map((r) => r.id), ['b', 'c']);
  assert.strictEqual(rows[0].status, 'no_show');
});
