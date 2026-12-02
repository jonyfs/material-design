const test = require('node:test');
const assert = require('node:assert');
const me = require('./meModel');

test('working hours are grouped by weekday, Monday first, with the minutes kept', () => {
  const slots = [
    {membershipId: 'm1', weekday: 2, startMin: 600, endMin: 780},
    {membershipId: 'm1', weekday: 2, startMin: 840, endMin: 1020},
    {membershipId: 'm1', weekday: 0, startMin: 600, endMin: 720},
    {membershipId: 'm2', weekday: 1, startMin: 540, endMin: 900},
  ];
  const rows = me.hoursRows(slots, 'm1');
  assert.deepStrictEqual(rows.map((r) => r.day), ['Tue', 'Sun']);
  assert.deepStrictEqual(rows[0].ranges, [{startMin: 600, endMin: 780}, {startMin: 840, endMin: 1020}]);
  assert.deepStrictEqual(me.hoursRows(slots, 'm2').map((r) => r.day), ['Mon']);
});

test('time off from now on is listed, past time off is not', () => {
  const rows = [
    {id: 't1', membershipId: 'm1', startMs: 100, endMs: 200, reason: 'day_off'},
    {id: 't2', membershipId: 'm1', startMs: 900, endMs: 1000, reason: 'vacation'},
    {id: 't3', membershipId: 'm2', startMs: 900, endMs: 1000, reason: 'course'},
  ];
  const out = me.timeOffRows(rows, 'm1', 500);
  assert.deepStrictEqual(out.map((r) => [r.id, r.reason]), [['t2', 'vacation']]);
});
