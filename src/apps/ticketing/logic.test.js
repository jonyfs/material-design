const test = require('node:test');
const assert = require('node:assert/strict');
const {quote, applyPromo, canAdd, ticketCode, filterEvents, splitTotal} = require('./logic');

const tiers = [{id: 'ga', price: 40, left: 10}, {id: 'vip', price: 120, left: 2}];

test('quote sums tiers and adds a 10 percent service fee', () => {
  const q = quote(tiers, {ga: 2}, null);
  assert.equal(q.subtotal, 80);
  assert.equal(q.fee, 8);
  assert.equal(q.discount, 0);
  assert.equal(q.total, 88);
});
test('quote caps the service fee at 15 per order', () => {
  assert.equal(quote(tiers, {vip: 2}, null).fee, 15);
});
test('quote applies a promo to the subtotal before the fee', () => {
  const q = quote(tiers, {ga: 2}, {code: 'EARLY10', pct: 10});
  assert.equal(q.discount, 8);
  assert.equal(q.total, 72 + 7.2);
});
test('quote of an empty cart is all zero', () => {
  assert.deepEqual(quote(tiers, {}, null), {subtotal: 0, fee: 0, discount: 0, total: 0, count: 0});
});
test('applyPromo accepts known codes case-insensitively and rejects others', () => {
  assert.deepEqual(applyPromo(' early10 '), {code: 'EARLY10', pct: 10});
  assert.equal(applyPromo('nope'), null);
  assert.equal(applyPromo(''), null);
});
test('canAdd respects seats left and a limit of 6 per order', () => {
  assert.equal(canAdd(tiers, {vip: 2}, 'vip'), false);
  assert.equal(canAdd(tiers, {ga: 5, vip: 1}, 'ga'), false);
  assert.equal(canAdd(tiers, {ga: 1}, 'ga'), true);
});
test('ticketCode is stable and 8 characters', () => {
  assert.equal(ticketCode('e1', 3).length, 8);
  assert.equal(ticketCode('e1', 3), ticketCode('e1', 3));
  assert.notEqual(ticketCode('e1', 3), ticketCode('e1', 4));
});
test('filterEvents matches text and category', () => {
  const ev = [{id: 1, title: 'Night Jazz', cat: 'Music'}, {id: 2, title: 'Bake Fair', cat: 'Food'}];
  assert.deepEqual(filterEvents(ev, 'jazz', null).map((e) => e.id), [1]);
  assert.deepEqual(filterEvents(ev, '', 'Food').map((e) => e.id), [2]);
  assert.equal(filterEvents(ev, 'zzz', null).length, 0);
});

test('splitTotal shares the total in proportion to ticket prices and sums exactly', () => {
  assert.deepEqual(splitTotal([40, 80, 80], 200), [40, 80, 80]);
  assert.deepEqual(splitTotal([40, 80, 80], 220), [44, 88, 88]);
  const s = splitTotal([10, 10, 10], 100);
  assert.deepEqual(s, [33.33, 33.33, 33.34]);
  assert.equal(Math.round(s.reduce((a, b) => a + b, 0) * 100) / 100, 100);
});
test('splitTotal of nothing is empty', () => {
  assert.deepEqual(splitTotal([], 50), []);
});
test('splitTotal never gives a negative share', () => {
  const s = splitTotal([1, 1, 1, 1, 1, 1], 0.03);
  assert.ok(s.every((x) => x >= 0), String(s));
  assert.equal(Math.round(s.reduce((a, b) => a + b, 0) * 100) / 100, 0.03);
});
