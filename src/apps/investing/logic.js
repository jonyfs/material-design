/* Pure logic for the Candle Folio demo. ALL numbers are fictional. Codes (CW-01) are not tickers of any exchange. */
const fx = require('../_shared/fixtures-core');

const SECTORS = ['Energy', 'Health', 'Retail', 'Tech', 'Industry'];
const INSTRUMENTS = Array.from({length: 10}, (_, i) => {
  const co = fx.company(`folio:${i}`);
  const r = fx.rng(`inst:${i}`);
  return {code: `CW-${String(i + 1).padStart(2, '0')}`, name: co.name, sector: SECTORS[i % SECTORS.length], base: Math.round((20 + r() * 180) * 100) / 100, vol: 0.01 + r() * 0.025, drift: (r() - 0.45) * 0.004};
});

const r2 = (v) => Math.round(v * 100) / 100;
const sum = (a) => a.reduce((s, v) => s + v, 0);
const find = (code) => INSTRUMENTS.find((i) => i.code === code);
const DAYS = 90;
const cache = new Map();

/** 90 daily candles ending on the fixed anchor day. Open is the previous close. */
function allCandles(code) {
  if (cache.has(code)) return cache.get(code);
  const inst = find(code);
  const r = fx.rng(`candles:${code}`);
  let prev = inst.base;
  const out = Array.from({length: DAYS}, (_, d) => {
    const o = prev;
    const c = Math.max(1, o * (1 + inst.drift + (r() - 0.5) * 2 * inst.vol));
    const h = Math.max(o, c) * (1 + r() * inst.vol * 0.6);
    const l = Math.min(o, c) * (1 - r() * inst.vol * 0.6);
    prev = c;
    return {o: r2(o), h: r2(Math.max(h, o, c)), l: r2(Math.max(0.5, Math.min(l, o, c))), c: r2(c), label: fx.formatDay(fx.daysFromAnchor(d - (DAYS - 1)))};
  });
  // rounding can break h/l ordering by a cent: enforce it
  for (const c of out) { c.h = Math.max(c.h, c.o, c.c); c.l = Math.min(c.l, c.o, c.c); }
  cache.set(code, out);
  return out;
}
const candles = (code, n) => allCandles(code).slice(-n);
const price = (code) => allCandles(code)[DAYS - 1].c;
const change = (code) => { const c = allCandles(code); return (c[DAYS - 1].c - c[DAYS - 2].c) / c[DAYS - 2].c; };

const MAX_PRICE = 1e6, MAX_QTY = 1e6;
const num = (v) => (typeof v === 'number' ? v : Number(String(v).trim()));

/** Limit orders are only accepted when marketable, and then fill at the market price. */
function fillPrice(o) { return price(o.code); }

function validateOrder(o, st) {
  const qty = num(o.qty);
  if (!Number.isFinite(qty) || !(qty >= 1)) return ['Enter a quantity of at least 1.'];
  if (qty > MAX_QTY) return [`Quantity is capped at ${MAX_QTY.toLocaleString('en-US')}.`];
  const px = price(o.code);
  if (o.type === 'limit') {
    const lim = num(o.limit);
    if (o.limit === '' || !Number.isFinite(lim) || !(lim > 0)) return ['Enter a limit price above zero.'];
    if (lim > MAX_PRICE) return [`Limit price is capped at $${MAX_PRICE.toLocaleString('en-US')}.`];
    if (o.side === 'buy' && lim < px) return [`A buy limit below the market price of $${px.toFixed(2)} would not fill. This demo has no open orders: raise the limit or use a market order.`];
    if (o.side === 'sell' && lim > px) return [`A sell limit above the market price of $${px.toFixed(2)} would not fill. This demo has no open orders: lower the limit or use a market order.`];
  }
  const whole = Math.floor(qty);
  const errs = [];
  if (o.side === 'buy' && whole * px > st.cash + 1e-9) errs.push(`Not enough cash: this order needs $${r2(whole * px).toFixed(2)}.`);
  if (o.side === 'sell' && whole > (st.holdings[o.code] || 0)) errs.push(`You hold only ${st.holdings[o.code] || 0} of ${o.code}.`);
  return errs;
}

function applyOrder(st, o) {
  const qty = Math.floor(num(o.qty));
  const px = fillPrice(o);
  const held = (st.holdings[o.code] || 0) + (o.side === 'buy' ? qty : -qty);
  const holdings = {...st.holdings};
  if (held > 0) holdings[o.code] = held; else delete holdings[o.code];
  return {cash: st.cash + (o.side === 'buy' ? -qty * px : qty * px), holdings};
}

/** Why an order cannot be reversed now (the inverse trade would leave negative holdings or cash), or null. */
function canRevert(st, o, px) {
  const qty = Math.floor(num(o.qty));
  if (o.side === 'buy' && (st.holdings[o.code] || 0) < qty) return `You no longer hold ${qty} of ${o.code}: part of it was sold, so this buy cannot be reversed.`;
  if (o.side === 'sell' && st.cash < qty * px - 1e-9) return 'Not enough cash to buy the shares back, so this sell cannot be reversed.';
  return null;
}

/** Undo of applyOrder: the inverse trade at the same price. Call canRevert first. */
function revertOrder(st, o, px) {
  const qty = Math.floor(num(o.qty));
  const held = (st.holdings[o.code] || 0) + (o.side === 'buy' ? -qty : qty);
  const holdings = {...st.holdings};
  if (held > 0) holdings[o.code] = held; else delete holdings[o.code];
  return {cash: st.cash + (o.side === 'buy' ? qty * px : -qty * px), holdings};
}

const positionsValue = (st) => sum(Object.entries(st.holdings).map(([c, q]) => q * price(c)));
const portfolioValue = (st) => st.cash + positionsValue(st);

function allocation(st) {
  const bySector = {};
  for (const [c, q] of Object.entries(st.holdings)) { const s = find(c).sector; bySector[s] = (bySector[s] || 0) + q * price(c); }
  return [...Object.entries(bySector).map(([label, value]) => ({label, value})), {label: 'Cash', value: st.cash}].filter((a) => a.value > 0);
}

/** Value of the current holdings over the last n days, ending at today's total value (cash held flat). */
function equityCurve(st, n) {
  return Array.from({length: n}, (_, i) => {
    const back = n - 1 - i;
    return st.cash + sum(Object.entries(st.holdings).map(([c, q]) => q * allCandles(c)[DAYS - 1 - back].c));
  });
}

function sortRows(rows, key, dir) {
  const m = dir === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => (typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key]) * m);
}

module.exports = {SECTORS, INSTRUMENTS, r2, sum, find, candles, price, change, validateOrder, fillPrice, applyOrder, canRevert, revertOrder, positionsValue, portfolioValue, allocation, equityCurve, sortRows, DAYS};
