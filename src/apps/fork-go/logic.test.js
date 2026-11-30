const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic');

const base = [];
const burger = {id: 'b1', name: 'Burger', price: 12.5};

test('addLine merges identical lines and keeps distinct options apart', () => {
  let c = L.addLine(base, burger, ['extra']);
  c = L.addLine(c, burger, ['extra']);
  c = L.addLine(c, burger, []);
  assert.strictEqual(c.length, 2);
  assert.strictEqual(c[0].qty, 2);
  assert.strictEqual(c[1].qty, 1);
});

test('setQty removes a line at zero and never mutates', () => {
  const c = L.addLine(base, burger, []);
  const same = L.setQty(c, c[0].key, 3);
  assert.strictEqual(same[0].qty, 3);
  assert.strictEqual(c[0].qty, 1);
  assert.deepStrictEqual(L.setQty(c, c[0].key, 0), []);
});

test('totals: delivery fee, tax, tip, promo', () => {
  let c = L.addLine(base, burger, []);
  c = L.setQty(c, c[0].key, 2); // 25.00
  const t = L.totals(c, {mode: 'delivery', fee: 3, tipPct: 10, promo: 'WELCOME10'});
  assert.strictEqual(t.subtotal, 25);
  assert.strictEqual(t.discount, 2.5);
  assert.strictEqual(t.fee, 3);
  assert.strictEqual(t.tip, 2.25);
  assert.strictEqual(t.tax, 1.8);
  assert.strictEqual(t.total, 29.55);
});

test('totals: pickup has no fee, empty cart is zero, unknown promo ignored', () => {
  assert.strictEqual(L.totals([], {mode: 'delivery', fee: 3, tipPct: 15}).total, 0);
  const c = L.addLine(base, burger, []);
  const t = L.totals(c, {mode: 'pickup', fee: 3, tipPct: 0, promo: 'NOPE'});
  assert.strictEqual(t.fee, 0);
  assert.strictEqual(t.discount, 0);
});

test('filterPlaces: query, cuisine, veg and speed', () => {
  const places = [
    {id: 1, name: 'Cedar Grill', cuisine: 'Grill', veg: false, minutes: 25},
    {id: 2, name: 'Willow Greens', cuisine: 'Salads', veg: true, minutes: 15},
    {id: 3, name: 'Harbor Noodles', cuisine: 'Noodles', veg: true, minutes: 40},
  ];
  assert.deepStrictEqual(L.filterPlaces(places, {query: 'wil'}).map((p) => p.id), [2]);
  assert.deepStrictEqual(L.filterPlaces(places, {cuisines: ['Grill', 'Noodles']}).map((p) => p.id), [1, 3]);
  assert.deepStrictEqual(L.filterPlaces(places, {veg: true, maxMinutes: 30}).map((p) => p.id), [2]);
  assert.strictEqual(L.filterPlaces(places, {}).length, 3);
});

test('nextStage clamps at the last stage', () => {
  assert.strictEqual(L.nextStage(0, 4), 1);
  assert.strictEqual(L.nextStage(3, 4), 3);
});

test('applyPromo keeps an applied code when a later one is invalid', () => {
  assert.deepStrictEqual(L.applyPromo('WELCOME10', 'nope'), {code: 'WELCOME10', ok: false, message: 'That code is not valid. Check it and try again.'});
  assert.deepStrictEqual(L.applyPromo('WELCOME10', '  '), {code: 'WELCOME10', ok: false, message: 'Enter a code first.'});
  assert.deepStrictEqual(L.applyPromo('', 'welcome10'), {code: 'WELCOME10', ok: true, message: 'WELCOME10 applied: 10% off'});
});
