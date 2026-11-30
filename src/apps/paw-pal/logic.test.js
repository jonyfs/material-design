const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic');

test('occursOn: every N days from the start day, never before it', () => {
  const t = {start: -2, every: 3};
  assert.strictEqual(L.occursOn(t, -2), true);
  assert.strictEqual(L.occursOn(t, 1), true);
  assert.strictEqual(L.occursOn(t, 0), false);
  assert.strictEqual(L.occursOn(t, -5), false);
  assert.strictEqual(L.occursOn({start: 0, every: 1}, 4), true);
});

test('tasksOn sorts by time and attaches the done flag', () => {
  const tasks = [
    {id: 'a', title: 'Dinner', time: '18:00', start: 0, every: 1},
    {id: 'b', title: 'Walk', time: '07:30', start: 0, every: 1},
    {id: 'c', title: 'Bath', time: '10:00', start: 0, every: 7},
  ];
  const out = L.tasksOn(tasks, 0, {'b@0': true});
  assert.deepStrictEqual(out.map((t) => t.id), ['b', 'c', 'a']);
  assert.strictEqual(out[0].done, true);
  assert.strictEqual(out[1].done, false);
  assert.deepStrictEqual(L.tasksOn(tasks, 3, {}).map((t) => t.id), ['b', 'a']);
});

test('toggleDone flips one occurrence only', () => {
  const a = L.toggleDone({}, 'a', 0);
  assert.deepStrictEqual(a, {'a@0': true});
  assert.deepStrictEqual(L.toggleDone(a, 'a', 0), {});
  assert.deepStrictEqual(L.toggleDone(a, 'a', 1), {'a@0': true, 'a@1': true});
});

test('vaccineStatus: ok, soon within 30 days, overdue after due date', () => {
  assert.deepStrictEqual(L.vaccineStatus(-100, 365, 0), {due: 265, status: 'ok', daysLeft: 265});
  assert.strictEqual(L.vaccineStatus(-340, 365, 0).status, 'soon');
  assert.strictEqual(L.vaccineStatus(-400, 365, 0).status, 'overdue');
  assert.strictEqual(L.vaccineStatus(-365, 365, 0).status, 'soon');
});

test('freeSlots removes booked times and past slots for today', () => {
  const all = L.freeSlots([], 0, 0);
  assert.strictEqual(all[0], '09:00');
  assert.strictEqual(all[all.length - 1], '16:30');
  const some = L.freeSlots([{day: 1, time: '09:30'}], 1, 0);
  assert.ok(!some.includes('09:30'));
  assert.ok(some.includes('09:00'));
  const later = L.freeSlots([], 0, 12);
  assert.strictEqual(later[0], '12:00');
});

test('shopTotals: free shipping over 50, discount of 10 percent with code', () => {
  const cart = [{id: 'x', price: 20, qty: 2}, {id: 'y', price: 5, qty: 1}];
  assert.deepStrictEqual(L.shopTotals(cart, ''), {subtotal: 45, shipping: 4.9, discount: 0, total: 49.9});
  assert.deepStrictEqual(L.shopTotals([{id: 'x', price: 60, qty: 1}], 'PAWS10'), {subtotal: 60, shipping: 0, discount: 6, total: 54});
  assert.deepStrictEqual(L.shopTotals([], 'PAWS10'), {subtotal: 0, shipping: 0, discount: 0, total: 0});
});

test('checkUpload: type and size', () => {
  assert.strictEqual(L.checkUpload({name: 'lab.pdf', size: 1024}, 5), null);
  assert.match(L.checkUpload({name: 'lab.exe', size: 10}, 5), /PDF|image/);
  assert.match(L.checkUpload({name: 'big.png', size: 6 * 1024 * 1024}, 5), /5 MB/);
});

test('ageLabel: months under two years, years after', () => {
  assert.strictEqual(L.ageLabel(7), '7 months');
  assert.strictEqual(L.ageLabel(25), '2 years');
  assert.strictEqual(L.ageLabel(12), '1 year');
});

test('ageLabel pluralises months and years at the edges', () => {
  assert.strictEqual(L.ageLabel(1), '1 month');
  assert.strictEqual(L.ageLabel(2), '2 months');
  assert.strictEqual(L.ageLabel(11), '11 months');
  assert.strictEqual(L.ageLabel(12), '1 year');
  assert.strictEqual(L.ageLabel(13), '13 months');
  assert.strictEqual(L.ageLabel(24), '2 years');
  assert.strictEqual(L.ageLabel(25), '2 years');
});

test('vaccineStatus boundaries: day 0 and day 30 are soon, day 31 ok, day -1 overdue', () => {
  assert.strictEqual(L.vaccineStatus(-365, 365, 0).status, 'soon');
  assert.strictEqual(L.vaccineStatus(-335, 365, 0).status, 'soon');
  assert.strictEqual(L.vaccineStatus(-334, 365, 0).status, 'ok');
  assert.strictEqual(L.vaccineStatus(-366, 365, 0).status, 'overdue');
});

test('applyCode keeps an applied code when a later one is invalid', () => {
  assert.deepStrictEqual(L.applyCode('PAWS10', 'nope'), {code: 'PAWS10', ok: false, message: 'That code is not valid. Check it and try again.'});
  assert.deepStrictEqual(L.applyCode('PAWS10', ''), {code: 'PAWS10', ok: false, message: 'Enter a code first.'});
  assert.deepStrictEqual(L.applyCode('', ' paws10 '), {code: 'PAWS10', ok: true, message: 'PAWS10 applied: 10% off'});
});
