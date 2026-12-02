const test = require('node:test');
const assert = require('node:assert');
const queue = require('./queueModel');

test('walk-ins still waiting come first in arrival order, served and left after them', () => {
  const state = {
    walkIns: [{id: 'walk-1', name: 'Ana'}, {id: 'walk-2', name: 'Ben'}, {id: 'walk-3', name: 'Cy'}],
    queue: {'walk-1': 'served', 'walk-3': 'left'},
  };
  const rows = queue.walkInRows(state);
  assert.deepStrictEqual(rows.map((r) => [r.id, r.status]), [['walk-2', 'waiting'], ['walk-1', 'served'], ['walk-3', 'left']]);
});

test('an empty session has no walk-in rows', () => {
  assert.deepStrictEqual(queue.walkInRows({walkIns: [], queue: {}}), []);
});

test('waitlist rows keep only waiting entries of this barber or any barber that covers the day', () => {
  const entries = [
    {id: 'w1', status: 'waiting', membershipId: 'm1', fromDay: '2026-06-14', toDay: '2026-06-16', createdAt: 1},
    {id: 'w2', status: 'waiting', membershipId: null, fromDay: '2026-06-15', toDay: '2026-06-15', createdAt: 2},
    {id: 'w3', status: 'waiting', membershipId: 'm2', fromDay: '2026-06-15', toDay: '2026-06-15', createdAt: 3},
    {id: 'w4', status: 'left', membershipId: 'm1', fromDay: '2026-06-15', toDay: '2026-06-15', createdAt: 4},
    {id: 'w5', status: 'waiting', membershipId: 'm1', fromDay: '2026-06-17', toDay: '2026-06-18', createdAt: 5},
  ];
  const rows = queue.waitingFor(entries, 'm1', '2026-06-15');
  assert.deepStrictEqual(rows.map((r) => r.id), ['w1', 'w2']);
});

test('gap offers ask the matcher for each open gap and keep only gaps someone can take', () => {
  const gaps = [{startMs: 1000, endMs: 2000}, {startMs: 3000, endMs: 4000}];
  const seen = [];
  const match = (slot) => { seen.push(slot.startMs); return slot.startMs === 3000 ? [{id: 'w9', customerName: 'Dee'}] : []; };
  const offers = queue.gapOffers(gaps, match);
  assert.deepStrictEqual(seen, [1000, 3000]);
  assert.deepStrictEqual(offers, [{startMs: 3000, endMs: 4000, entries: [{id: 'w9', customerName: 'Dee'}]}]);
});
