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

test('the dispatch site passes the effective status, so the engine guard sees a done visit as done', () => {
  const visit = {id: 'd1', status: 'done', startMs: 0, endMs: 1800000};
  const st = s.initial();
  const action = s.actionFor(visit, st, 'checkIn');
  assert.strictEqual(action.from, 'done');
  assert.strictEqual(s.apply(st, action), st);
});

test('a confirmed visit gets the effective status after a session override', () => {
  const visit = {id: 'd2', status: 'confirmed', startMs: 0, endMs: 1800000};
  const st = s.apply(s.initial(), {type: 'noShow', id: 'd2', from: 'confirmed'});
  assert.strictEqual(s.actionFor(visit, st, 'checkIn').from, 'no_show');
});

test('a walk-in is added to the queue and undo removes it again', () => {
  let st = s.initial();
  st = s.apply(st, {type: 'walkIn', name: 'Ana Lee'});
  assert.deepStrictEqual(st.walkIns.map((w) => [w.id, w.name]), [['walk-1', 'Ana Lee']]);
  assert.strictEqual(st.undo.length, 1);
  st = s.undo(st);
  assert.deepStrictEqual(st.walkIns, []);
});

test('a walk-in name must be ASCII, trimmed and 1 to 40 characters, or the add is refused', () => {
  const st = s.initial();
  assert.strictEqual(s.apply(st, {type: 'walkIn', name: '   '}), st);
  assert.strictEqual(s.apply(st, {type: 'walkIn', name: `Jose ${String.fromCharCode(233)}`}), st);
  assert.strictEqual(s.apply(st, {type: 'walkIn', name: 'x'.repeat(41)}), st);
  assert.strictEqual(s.apply(st, {type: 'walkIn', name: '  Ana  '}).walkIns[0].name, 'Ana');
});

test('a waiting walk-in can be marked served or left once, and undo puts it back to waiting', () => {
  let st = s.apply(s.initial(), {type: 'walkIn', name: 'Ben'});
  st = s.apply(st, {type: 'serve', id: 'walk-1'});
  assert.strictEqual(st.queue['walk-1'], 'served');
  assert.strictEqual(s.apply(st, {type: 'leave', id: 'walk-1'}), st);
  st = s.undo(st);
  assert.strictEqual(st.queue['walk-1'], undefined);
  st = s.apply(st, {type: 'leave', id: 'walk-1'});
  assert.strictEqual(st.queue['walk-1'], 'left');
});

test('serve and leave for an unknown walk-in change nothing', () => {
  const st = s.initial();
  assert.strictEqual(s.apply(st, {type: 'serve', id: 'walk-9'}), st);
});
