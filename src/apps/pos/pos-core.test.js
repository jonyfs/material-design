const test = require('node:test');
const assert = require('node:assert/strict');
const p = require('./pos-core');

const menu = [{id: 'a', price: 1250}, {id: 'b', price: 399}];

test('formatCents prints dollars, pads cents and handles negatives and big values', () => {
  assert.equal(p.formatCents(0), '$0.00');
  assert.equal(p.formatCents(5), '$0.05');
  assert.equal(p.formatCents(1250), '$12.50');
  assert.equal(p.formatCents(-1250), '-$12.50');
  assert.equal(p.formatCents(123456789), '$1,234,567.89');
});

test('parseCents accepts up to two decimals and rejects junk, Infinity and huge values', () => {
  assert.equal(p.parseCents('12.5'), 1250);
  assert.equal(p.parseCents('$1,200'), 120000);
  assert.equal(p.parseCents('0.07'), 7);
  for (const bad of ['', 'abc', '-3', '1e999', 'Infinity', 'NaN', '1.234', '99999999', '0']) assert.ok(Number.isNaN(p.parseCents(bad)), bad);
});

test('setQty adds, updates, removes at zero, caps at 99 and ignores NaN', () => {
  let l = p.setQty([], 'a', 2);
  assert.deepEqual(l, [{itemId: 'a', qty: 2}]);
  l = p.setQty(l, 'a', 3);
  assert.deepEqual(l, [{itemId: 'a', qty: 3}]);
  assert.deepEqual(p.setQty(l, 'a', 0), []);
  assert.deepEqual(p.setQty(l, 'a', -4), []);
  assert.equal(p.setQty(l, 'a', 500)[0].qty, 99);
  assert.equal(p.setQty(l, 'a', NaN), l);
  assert.equal(p.setQty(l, 'a', 2.9)[0].qty, 2);
});

test('subtotal ignores unknown items; empty is zero', () => {
  assert.equal(p.subtotal([], menu), 0);
  assert.equal(p.subtotal([{itemId: 'a', qty: 2}, {itemId: 'b', qty: 1}, {itemId: 'zzz', qty: 9}], menu), 2899);
});

test('discount, tax and tip round half up and clamp', () => {
  assert.equal(p.discountCents(1000, 0), 0);
  assert.equal(p.discountCents(1000, 100), 1000);
  assert.equal(p.discountCents(1000, 150), 1000);
  assert.equal(p.discountCents(1000, -5), 0);
  assert.equal(p.discountCents(1005, 10), 101);
  assert.equal(p.taxCents(1000, 825), 83);
  assert.equal(p.taxCents(0, 825), 0);
  assert.equal(p.tipCents(1000, 18), 180);
});

test('totals: tax and tip use the discounted subtotal, and add up exactly', () => {
  const t = p.totals({lines: [{itemId: 'a', qty: 2}], menu, discountPct: 10, tipPct: 20, taxBp: 800});
  assert.deepEqual(t, {subtotal: 2500, discount: 250, tax: 180, tip: 450, total: 2880});
  assert.equal(p.totals({lines: [], menu, discountPct: 50, tipPct: 20, taxBp: 800}).total, 0);
  const full = p.totals({lines: [{itemId: 'a', qty: 1}], menu, discountPct: 100, tipPct: 0, taxBp: 800});
  assert.equal(full.total, 0);
});

test('splitBill shares always sum to the total, remainder on the last', () => {
  assert.deepEqual(p.splitBill(1000, 3), [333, 333, 334]);
  assert.deepEqual(p.splitBill(1000, 1), [1000]);
  assert.deepEqual(p.splitBill(0, 4), [0, 0, 0, 0]);
  assert.deepEqual(p.splitBill(1000, 0), []);
  assert.deepEqual(p.splitBill(1000, 2.5), []);
  assert.equal(p.splitBill(99999999, 7).reduce((a, b) => a + b, 0), 99999999);
});

test('tableState derives from the order', () => {
  assert.equal(p.tableState(null), 'free');
  assert.equal(p.tableState({status: 'open', lines: [], kitchen: 'none'}), 'ordering');
  assert.equal(p.tableState({status: 'open', lines: [{itemId: 'a', qty: 1}], kitchen: 'cooking'}), 'cooking');
  assert.equal(p.tableState({status: 'open', lines: [{itemId: 'a', qty: 1}], kitchen: 'ready'}), 'ready');
  assert.equal(p.tableState({status: 'open', lines: [{itemId: 'a', qty: 1}], kitchen: 'served'}), 'dining');
  assert.equal(p.tableState({status: 'paid', lines: [], kitchen: 'ready'}), 'free');
  assert.equal(p.tableState({status: 'void', lines: [], kitchen: 'none'}), 'free');
});

test('weeklyHours sums open intervals, skips closed days and invalid intervals', () => {
  const day = (open, ...iv) => ({open, intervals: iv.map(([start, end]) => ({start, end}))});
  assert.equal(p.weeklyHours([]), 0);
  assert.equal(p.weeklyHours([day(true, ['11:00', '22:00']), day(false, ['11:00', '22:00'])]), 11);
  assert.equal(p.weeklyHours([day(true, ['11:00', '14:30'], ['17:00', '22:00'])]), 8.5);
  assert.equal(p.weeklyHours([day(true, ['22:00', '11:00'])]), 0);
  assert.equal(p.weeklyHours([day(true, ['09:00', '09:00'])]), 0);
});

test('cutAtHour keeps hours up to and including the demo hour', () => {
  assert.deepEqual(p.cutAtHour([1, 2, 3, 4], 2), [1, 2, 3]);
  assert.deepEqual(p.cutAtHour([1, 2], 9), [1, 2]);
  assert.deepEqual(p.cutAtHour([1, 2], -1), []);
});

test('plural', () => {
  assert.equal(p.plural(1, 'order'), '1 order');
  assert.equal(p.plural(0, 'order'), '0 orders');
});

test('restoreLine puts a removed line back at its index, and is a no-op when the item is back already', () => {
  const lines = [{itemId: 'a', qty: 1}, {itemId: 'c', qty: 2}];
  assert.deepEqual(p.restoreLine(lines, {line: {itemId: 'b', qty: 3}, index: 1}), [{itemId: 'a', qty: 1}, {itemId: 'b', qty: 3}, {itemId: 'c', qty: 2}]);
  assert.deepEqual(p.restoreLine([], {line: {itemId: 'b', qty: 3}, index: 5}), [{itemId: 'b', qty: 3}]);
  assert.equal(p.restoreLine(lines, {line: {itemId: 'a', qty: 9}, index: 0}), null);
});

test('reopenVoid only reopens a void order whose table is still free', () => {
  const orders = [{id: 'o1', tableId: 't1', status: 'void'}, {id: 'o2', tableId: 't2', status: 'open'}];
  assert.deepEqual(p.reopenVoid(orders, 'o1').map((o) => o.status), ['open', 'open']);
  assert.equal(p.reopenVoid(orders, 'o2'), null);
  assert.equal(p.reopenVoid(orders, 'zzz'), null);
  assert.equal(p.reopenVoid([...orders, {id: 'o3', tableId: 't1', status: 'open'}], 'o1'), null);
  assert.equal(p.reopenVoid([{id: 'o1', tableId: 't1', status: 'paid'}], 'o1'), null);
});

test('replaceToast: a newer action always replaces the older toast', () => {
  const first = {kind: 'line', orderId: 'o1'};
  const second = {kind: 'void', orderId: 'o1'};
  assert.equal(p.replaceToast(first, second), second);
  assert.equal(p.replaceToast(second, null), null);
});
