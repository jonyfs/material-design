const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

test('instruments use non-ticker codes and fictional names', () => {
  assert.ok(L.INSTRUMENTS.length >= 8);
  for (const i of L.INSTRUMENTS) assert.match(i.code, /^[A-Z]{2}-\d{2}$/);
  assert.equal(new Set(L.INSTRUMENTS.map((i) => i.code)).size, L.INSTRUMENTS.length);
});

test('candles are deterministic and obey high >= max(o,c), low <= min(o,c)', () => {
  const a = L.candles('CW-01', 60);
  assert.equal(a.length, 60);
  assert.deepEqual(a, L.candles('CW-01', 60));
  for (const c of a) { assert.ok(c.h >= Math.max(c.o, c.c)); assert.ok(c.l <= Math.min(c.o, c.c)); assert.ok(c.l > 0); }
});

test('price is the last close and change is relative to the previous close', () => {
  const c = L.candles('CW-01', 60);
  assert.equal(L.price('CW-01'), c[59].c);
  const ch = L.change('CW-01');
  assert.equal(Math.round(ch * 1e6), Math.round(((c[59].c - c[58].c) / c[58].c) * 1e6));
});

test('validateOrder: quantity, funds, holdings, limit price', () => {
  const st = {cash: 1000, holdings: {'CW-01': 5}};
  assert.deepEqual(L.validateOrder({side: 'buy', code: 'CW-01', qty: 0, type: 'market'}, st), ['Enter a quantity of at least 1.']);
  assert.ok(L.validateOrder({side: 'buy', code: 'CW-01', qty: 100000, type: 'market'}, st)[0].startsWith('Not enough cash'));
  assert.ok(L.validateOrder({side: 'sell', code: 'CW-01', qty: 6, type: 'market'}, st)[0].startsWith('You hold only 5'));
  assert.ok(L.validateOrder({side: 'buy', code: 'CW-01', qty: 1, type: 'limit', limit: 0}, st)[0].startsWith('Enter a limit'));
  assert.deepEqual(L.validateOrder({side: 'sell', code: 'CW-01', qty: 5, type: 'market'}, st), []);
});

test('applyOrder moves cash and holdings and undo restores', () => {
  const st = {cash: 10000, holdings: {}};
  const o = {side: 'buy', code: 'CW-01', qty: 3, type: 'market'};
  const next = L.applyOrder(st, o);
  assert.equal(next.holdings['CW-01'], 3);
  assert.equal(L.r2(next.cash), L.r2(10000 - 3 * L.price('CW-01')));
  const back = L.revertOrder(next, o, L.price('CW-01'));
  assert.deepEqual(back, st);
});

test('selling everything removes the holding', () => {
  const st = {cash: 0, holdings: {'CW-01': 2}};
  assert.equal('CW-01' in L.applyOrder(st, {side: 'sell', code: 'CW-01', qty: 2, type: 'market'}).holdings, false);
});

test('portfolio value and allocation sum to the total', () => {
  const st = {cash: 500, holdings: {'CW-01': 2, 'CW-02': 4}};
  const v = L.portfolioValue(st);
  const alloc = L.allocation(st);
  assert.equal(L.r2(alloc.reduce((s, a) => s + a.value, 0)), L.r2(v));
});

test('equityCurve length matches the range and ends at the current value', () => {
  const st = {cash: 500, holdings: {'CW-01': 2}};
  const c = L.equityCurve(st, 30);
  assert.equal(c.length, 30);
  assert.equal(L.r2(c[29]), L.r2(L.portfolioValue(st)));
});

test('sortRows sorts numbers and text, both directions', () => {
  const rows = [{n: 'b', v: 2}, {n: 'a', v: 3}, {n: 'c', v: 1}];
  assert.deepEqual(L.sortRows(rows, 'v', 'asc').map((r) => r.n), ['c', 'b', 'a']);
  assert.deepEqual(L.sortRows(rows, 'n', 'desc').map((r) => r.n), ['c', 'b', 'a']);
});

test('limit orders: marketable fills at market, otherwise rejected with a clear message', () => {
  const st = {cash: 100000, holdings: {'CW-01': 5}};
  const px = L.price('CW-01');
  assert.match(L.validateOrder({side: 'buy', code: 'CW-01', qty: 1, type: 'limit', limit: 0.01}, st)[0], /below the market price/);
  assert.deepEqual(L.validateOrder({side: 'buy', code: 'CW-01', qty: 1, type: 'limit', limit: px + 1}, st), []);
  assert.match(L.validateOrder({side: 'sell', code: 'CW-01', qty: 1, type: 'limit', limit: px + 50}, st)[0], /above the market price/);
  assert.equal(L.fillPrice({side: 'buy', code: 'CW-01', type: 'limit', limit: px + 1}), px);
});

test('prices and quantities must be finite and capped', () => {
  const st = {cash: 1e12, holdings: {'CW-01': 5}};
  for (const limit of [Infinity, '1e999', NaN, 'abc', 1e9]) {
    assert.ok(L.validateOrder({side: 'buy', code: 'CW-01', qty: 1, type: 'limit', limit}, st).length > 0, String(limit));
  }
  assert.ok(L.validateOrder({side: 'buy', code: 'CW-01', qty: Infinity, type: 'market'}, st).length > 0);
  assert.ok(L.validateOrder({side: 'buy', code: 'CW-01', qty: 1e9, type: 'market'}, st).length > 0);
});

test('canRevert refuses a reverse that would make holdings or cash negative', () => {
  const st0 = {cash: 10000, holdings: {}};
  const buy = {side: 'buy', code: 'CW-01', qty: 5, type: 'market'};
  const sell = {side: 'sell', code: 'CW-01', qty: 5, type: 'market'};
  const px = L.price('CW-01');
  const afterBuy = L.applyOrder(st0, buy);
  const afterSell = L.applyOrder(afterBuy, sell);
  assert.equal(L.canRevert(afterBuy, buy, px), null);
  assert.match(L.canRevert(afterSell, buy, px), /no longer hold/i);
  assert.match(L.canRevert({cash: 0, holdings: {}}, sell, px), /cash/i);
});
