const test = require('node:test');
const assert = require('node:assert');
const model = require('./frontDeskModel');
const session = require('./session');

test('checkout sums the item snapshots and the tip in integer cents', () => {
  const items = [{priceCentsSnapshot: 3500}, {priceCentsSnapshot: 1200}];
  const c = model.checkoutFor(items, 1500);
  assert.strictEqual(c.subtotalCents, 4700);
  assert.strictEqual(c.tipCents, 705);
  assert.strictEqual(c.totalCents, 5405);
  assert.ok(Number.isSafeInteger(c.totalCents));
});

test('payment lines always sum to the amount, for every method', () => {
  for (const method of ['cash', 'card', 'split']) {
    const lines = model.splitLines(4999, method);
    assert.strictEqual(lines.reduce((a, l) => a + l.cents, 0), 4999, method);
  }
  assert.deepStrictEqual(model.splitLines(4999, 'cash'), [{method: 'cash', cents: 4999}]);
  assert.strictEqual(model.splitLines(4999, 'split').length, 2);
  for (const total of [1, 2, 3, 101, 5405, 100000]) {
    const parts = model.splitLines(total, 'split');
    assert.strictEqual(parts.reduce((a, l) => a + l.cents, 0), total, String(total));
    assert.ok(parts.every((l) => Number.isSafeInteger(l.cents) && l.cents >= 0), String(total));
  }
});

test('wait estimate is zero with nobody ahead and rounds up per barber', () => {
  assert.strictEqual(model.waitEstimateMin(0, 30, 3), 0);
  assert.strictEqual(model.waitEstimateMin(4, 30, 3), 40);
  assert.strictEqual(model.waitEstimateMin(1, 25, 2), 13);
});

test('client search matches names case-insensitively and an empty query finds nothing', () => {
  const customers = [{id: 'c1', firstName: 'Dara', lastName: 'Okafor'}, {id: 'c2', firstName: 'Sam', lastName: 'Reed'}];
  assert.deepStrictEqual(model.searchClients(customers, '').map((c) => c.id), []);
  assert.deepStrictEqual(model.searchClients(customers, 'DARA').map((c) => c.id), ['c1']);
  assert.deepStrictEqual(model.searchClients(customers, 'reed').map((c) => c.id), ['c2']);
});

test('taking a payment records it in session state, refuses bad lines, and undo removes it', () => {
  let st = session.initial();
  const pay = {type: 'pay', id: 'a1', totalCents: 5405, lines: model.splitLines(5405, 'split')};
  st = session.apply(st, pay);
  assert.ok(st.payments.a1);
  assert.strictEqual(st.payments.a1.totalCents, 5405);
  assert.strictEqual(session.apply(st, pay), st, 'a second payment for the same visit is refused');
  const bad = {type: 'pay', id: 'a2', totalCents: 100, lines: [{method: 'cash', cents: 99}]};
  assert.strictEqual(session.apply(session.initial(), bad).payments.a2, undefined);
  st = session.undo(st);
  assert.strictEqual(st.payments.a1, undefined);
});

test('check-in from the floor still goes through the barber session and undoes', () => {
  let st = session.initial();
  st = session.apply(st, {type: 'checkIn', id: 'a9', from: 'confirmed'});
  assert.strictEqual(session.statusOf(st, {id: 'a9', status: 'confirmed'}), 'in_service');
  st = session.undo(st);
  assert.strictEqual(session.statusOf(st, {id: 'a9', status: 'confirmed'}), 'confirmed');
});

test('floor groups visits by effective status: arriving, in the chair, finished', () => {
  const now = 1000;
  const visits = [
    {id: 'a', status: 'confirmed', startMs: 2000, endMs: 3000},
    {id: 'b', status: 'in_service', startMs: 500, endMs: 1500},
    {id: 'c', status: 'done', startMs: 100, endMs: 400},
    {id: 'd', status: 'confirmed', startMs: 4000, endMs: 5000},
    {id: 'e', status: 'confirmed', startMs: 100, endMs: 900},
  ];
  let st = session.initial();
  st = session.apply(st, {type: 'noShow', id: 'd', from: 'confirmed'});
  const g = model.floorGroups(visits, st, now);
  assert.deepStrictEqual(g.arriving.map((v) => v.id), ['a']);
  assert.deepStrictEqual(g.inChair.map((v) => v.id), ['b']);
  assert.deepStrictEqual(g.finished.map((v) => v.id), ['c', 'e', 'd']);
});
