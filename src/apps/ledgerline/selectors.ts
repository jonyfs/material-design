import {sim, type Sim} from './store';
import {timeLabel, dayLabel} from './fmt';

/** One-entry memo keyed by the engine state reference: a tick makes a new state, everything else reuses the last result. */
function memo<R>(fn: (s: Sim) => R): (s: Sim) => R {
  let ps: Sim | null = null;
  let pr: R;
  return (s) => { if (s !== ps) { pr = fn(s); ps = s; } return pr; };
}

export const windowLabels = (s: Sim, len: number) => Array.from({length: len}, (_, i) => timeLabel(s.clock - (len - 1 - i) * sim.STEP_MIN));
export const dayLabels = (s: Sim) => s.daily.map((d) => dayLabel(d.day * 1440).slice(5));

export const lowStock = memo((s) => s.products.filter((p) => sim.available(s, p.sku) < p.reorder).map((p) => ({...p, free: sim.available(s, p.sku)})));
export const orderCounts = memo((s) => {
  const c: Record<string, number> = {new: 0, picking: 0, shipped: 0, delivered: 0, cancelled: 0};
  for (const o of s.salesOrders) c[o.status] += 1;
  return c;
});
export const invoiceCounts = memo((s) => {
  const c: Record<string, number> = {draft: 0, approved: 0, partial: 0, paid: 0, void: 0, refunded: 0};
  for (const i of s.invoices) c[i.status] += 1;
  return c;
});
export const kpis = memo((s) => {
  const ar = sim.receivables(s);
  const ap = sim.payables(s);
  const cash = s.series.cash;
  const first = cash[0] ?? s.accounts['1000'];
  const last = cash[cash.length - 1] ?? first;
  const rev = s.series.revenue;
  const overdue = s.invoices.filter((i) => sim.isOpen(i) && i.due < s.clock).reduce((a, i) => a + sim.balance(i), 0);
  const pl = sim.profitAndLoss(s);
  return {
    cash: s.accounts['1000'], cashDelta: first === 0 ? 0 : Math.round(((last - first) / first) * 1000) / 10,
    ar: ar.total, ap: ap.total, overdue, inventory: s.accounts['1200'], net: pl.net, revenue: pl.revenue, gross: pl.gross,
    revenueWindow: rev.reduce((a, b) => a + b, 0), openOrders: s.salesOrders.filter((o) => o.status === 'new' || o.status === 'picking').length,
    drafts: s.invoices.filter((i) => i.status === 'draft').length, unmatched: s.bank.filter((b) => !b.matched).length, ordersWindow: s.series.orders.reduce((a, b) => a + b, 0),
  };
});
/** Candles from the rolling cash window: 6 steps per candle. */
export const cashCandles = memo((s) => {
  const c = s.series.cash;
  const out: {o: number; h: number; l: number; c: number; label: string}[] = [];
  for (let i = 0; i + 6 <= c.length; i += 6) {
    const w = c.slice(i, i + 6);
    out.push({o: w[0] / 100, h: Math.max(...w) / 100, l: Math.min(...w) / 100, c: w[w.length - 1] / 100, label: timeLabel(s.clock - (c.length - i - 6) * sim.STEP_MIN)});
  }
  return out;
});
export const customerTotals = memo((s) => {
  const t = new Map<string, number>();
  for (const i of s.invoices) if (i.status !== 'void' && i.status !== 'draft') t.set(i.customer, (t.get(i.customer) ?? 0) + i.total);
  for (const c of s.customers) if (!t.has(c.id)) t.set(c.id, 0);
  return t;
});
export const stockRows = memo((s) => s.products.map((p) => {
  const hb = sim.onHand(s, p.sku, 'HB'), np = sim.onHand(s, p.sku, 'NP'), sc = sim.onHand(s, p.sku, 'SC');
  const total = hb + np + sc;
  return {sku: p.sku, name: p.name, cat: p.cat, total, free: total - sim.reserved(s, p.sku), reorder: p.reorder, hb, np, sc, value: (total * p.cost) / 100, cost: p.cost / 100, price: p.price / 100};
}));
