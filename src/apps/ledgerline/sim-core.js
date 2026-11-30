/*
 * Ledgerline simulation engine. Pure and seeded: tick(state, seed, n) advances the demo business by n steps of
 * 15 simulated minutes. Nothing here reads the real clock. All money is integer cents; all quantities are integers;
 * all ids come from monotonic counters kept in the state; every collection is bounded.
 * Every stock and cash movement goes through a balanced journal entry, so the ledger is the single source of truth:
 *   Inventory (1200) = sum of lots, Receivables (1100) = open invoice balances, Payables (2000) = open bills.
 * Every function returns a NEW state and leaves its input untouched. Fictional company, fictional data.
 */
const fx = require('../_shared/fixtures-core');

/** Fixture company names ending in "Supply" (Orchard Supply, Harbor Supply...) collide with real businesses: show "Trading" instead. */
const safeName = (n) => n.replace(/ Supply$/, ' Trading');
/** Makes a list of names unique by adding Group, then a number. */
function uniqueNames(list) {
  const seen = new Set();
  for (const item of list) { let n = item.name; for (const suffix of [' Group', ' Group 2', ' Group 3', ' Group 4']) { if (!seen.has(n)) break; n = item.name + suffix; } item.name = n; seen.add(n); }
}
const STEP_MIN = 15;
const PERIOD_MIN = 30 * 1440;
const TAX_BPS = 800;
const WAREHOUSES = [{id: 'HB', name: 'Harbor warehouse', capacity: 6000}, {id: 'NP', name: 'North pier depot', capacity: 6000}, {id: 'SC', name: 'Stone Creek yard', capacity: 6000}];
const ORDER_STATES = ['new', 'picking', 'shipped', 'delivered', 'cancelled'];
const TRANSITIONS = {new: ['picking', 'cancelled'], picking: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: []};
const LIMITS = {journal: 60, events: 40, notifications: 30, orders: 120, invoices: 150, bank: 60, bills: 60, window: 48, daily: 30, lots: 400};
const ACCOUNTS = [
  {code: '1000', name: 'Cash and bank', type: 'asset'},
  {code: '1100', name: 'Accounts receivable', type: 'asset'},
  {code: '1200', name: 'Inventory', type: 'asset'},
  {code: '2000', name: 'Accounts payable', type: 'liability'},
  {code: '2100', name: 'Sales tax payable', type: 'liability'},
  {code: '3000', name: 'Owner equity', type: 'equity'},
  {code: '4000', name: 'Sales revenue', type: 'revenue'},
  {code: '5000', name: 'Cost of goods sold', type: 'expense'},
  {code: '6000', name: 'Operating expenses', type: 'expense'},
  {code: '6100', name: 'Inventory adjustments', type: 'expense'},
];
const CODES = new Set(ACCOUNTS.map((a) => a.code));
const CONTROL = new Set(['1100', '1200', '2000']);
const MAX_CENTS = 1e12;
const MAX_BALANCE = 1e15;
const NON_NEGATIVE = new Set(['1000', '1100', '1200']);
const MAX_QTY = 1e6;

const isCents = (n) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n <= MAX_CENTS;
const isQty = (n) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n <= MAX_QTY;
const clone = (s) => structuredClone(s);
const fail = (state, error, extra) => ({ok: false, error, state, ...extra});
const pad = (n) => String(n);

function nid(s, kind, prefix) { s.counters[kind] += 1; return `${prefix}-${pad(s.counters[kind])}`; }

/** Splits `total` over `weights` in proportion; the rounding remainder lands on the LAST entry, so the parts always sum to `total`. */
function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map((w) => (sum > 0 ? Math.floor((total * w) / sum) : 0));
  const used = out.reduce((a, b) => a + b, 0);
  out[out.length - 1] += total - used;
  return out;
}

const period = (s) => Math.floor(s.clock / PERIOD_MIN);
const trim = (arr, n) => { if (arr.length > n) arr.length = n; };

function notify(s, kind, msg, target) {
  s.notifications.unshift({id: nid(s, 'ntf', 'NT'), kind, msg, at: s.clock, read: false, target: target || null});
  trim(s.notifications, LIMITS.notifications);
  s.events.unshift({id: nid(s, 'evt', 'EV'), kind, msg, at: s.clock});
  trim(s.events, LIMITS.events);
}
function log(s, kind, msg) {
  s.events.unshift({id: nid(s, 'evt', 'EV'), kind, msg, at: s.clock});
  trim(s.events, LIMITS.events);
}

/** Internal posting. Lines are validated by the callers that take user input; this guards the invariant for everything. */
function post(s, memo, lines, src, per) {
  const dr = lines.reduce((a, l) => a + l.dr, 0);
  const cr = lines.reduce((a, l) => a + l.cr, 0);
  if (dr !== cr) throw new Error(`unbalanced entry ${memo}: ${dr} vs ${cr}`);
  const clean = lines.filter((l) => l.dr > 0 || l.cr > 0);
  // No posting may leave an asset account (cash, receivables, inventory) below zero, or any balance beyond the safe range.
  const next = {};
  for (const l of clean) next[l.acct] = (next[l.acct] === undefined ? s.accounts[l.acct] : next[l.acct]) + l.dr - l.cr;
  for (const [code, v] of Object.entries(next)) {
    if (!Number.isSafeInteger(v) || Math.abs(v) > MAX_BALANCE) throw new Error('That amount is too large');
    if (NON_NEGATIVE.has(code) && v < 0) throw new Error(code === '1000' ? 'That entry would take cash below zero' : `That entry would take account ${code} below zero`);
  }
  for (const l of clean) s.accounts[l.acct] += l.dr - l.cr;
  const id = nid(s, 'je', 'JE');
  s.journal.unshift({id, memo, src: src || 'system', at: s.clock, period: per === undefined ? period(s) : per, lines: clean});
  trim(s.journal, LIMITS.journal);
  return id;
}

/* ---------- selectors (pure) ---------- */
const onHand = (s, sku, wh) => s.lots.reduce((a, l) => (l.sku === sku && (!wh || l.wh === wh) ? a + l.qty : a), 0);
const reserved = (s, sku) => s.salesOrders.reduce((a, o) => (o.status === 'picking' ? a + o.lines.reduce((b, l) => (l.sku === sku ? b + l.qty : b), 0) : a), 0);
const available = (s, sku) => onHand(s, sku) - reserved(s, sku);
const siteUnits = (s, wh) => s.lots.reduce((a, l) => (l.wh === wh ? a + l.qty : a), 0);
const inventoryValue = (s) => s.lots.reduce((a, l) => a + l.qty * l.cost, 0);
const balance = (i) => i.total - i.paid;
const isOpen = (i) => i.status === 'approved' || i.status === 'partial';
const BUCKETS = ['Current', '1 to 30 days', '31 to 60 days', 'Over 60 days'];
function bucketOf(clock, due) {
  const d = Math.floor((clock - due) / 1440);
  return d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : 3;
}
function receivables(s) {
  const buckets = BUCKETS.map((label) => ({label, amount: 0, count: 0}));
  let total = 0;
  for (const i of s.invoices) if (isOpen(i)) { const b = buckets[bucketOf(s.clock, i.due)]; b.amount += balance(i); b.count += 1; total += balance(i); }
  return {buckets, total};
}
function payables(s) {
  const buckets = BUCKETS.map((label) => ({label, amount: 0, count: 0}));
  let total = 0;
  for (const b of s.bills) if (b.amount > b.paid) { const k = buckets[bucketOf(s.clock, b.due)]; k.amount += b.amount - b.paid; k.count += 1; total += b.amount - b.paid; }
  return {buckets, total};
}
const openBills = (s) => s.bills.reduce((a, b) => a + (b.amount - b.paid), 0);
function trialBalance(s) {
  const rows = ACCOUNTS.map((a) => ({...a, balance: s.accounts[a.code], debit: Math.max(0, s.accounts[a.code]), credit: Math.max(0, -s.accounts[a.code])}));
  return {rows, debit: rows.reduce((a, r) => a + r.debit, 0), credit: rows.reduce((a, r) => a + r.credit, 0)};
}
function profitAndLoss(s) {
  const revenue = -s.accounts['4000'], cogs = s.accounts['5000'], opex = s.accounts['6000'] + s.accounts['6100'];
  return {revenue, cogs, gross: revenue - cogs, opex, net: revenue - cogs - opex};
}
function balanceSheet(s) {
  const pl = profitAndLoss(s);
  const assets = s.accounts['1000'] + s.accounts['1100'] + s.accounts['1200'];
  const liabilities = -(s.accounts['2000'] + s.accounts['2100']);
  const equity = -s.accounts['3000'] + pl.net;
  return {cash: s.accounts['1000'], receivables: s.accounts['1100'], inventory: s.accounts['1200'], assets, payable: -s.accounts['2000'], tax: -s.accounts['2100'], liabilities, owner: -s.accounts['3000'], earnings: pl.net, equity};
}
const canTransition = (a, b) => (TRANSITIONS[a] || []).includes(b);
const customerName = (s, id) => (s.customers.find((c) => c.id === id) || {name: id}).name;

/* ---------- internal state changes (mutate the working clone) ---------- */
function consume(s, sku, qty, wh) {
  let left = qty, cost = 0;
  for (const l of s.lots) {
    if (left === 0) break;
    if (l.sku !== sku || (wh && l.wh !== wh)) continue;
    const take = Math.min(l.qty, left);
    l.qty -= take; left -= take; cost += take * l.cost;
  }
  if (left !== 0) throw new Error(`stock short for ${sku}`);
  s.lots = s.lots.filter((l) => l.qty > 0);
  return cost;
}
function addLot(s, sku, wh, qty, cost) {
  const hit = s.lots.find((l) => l.sku === sku && l.wh === wh && l.cost === cost);
  if (hit) hit.qty += qty; else s.lots.push({id: nid(s, 'lot', 'LT'), sku, wh, qty, cost});
}
function bankTxn(s, kind, amount, ref) {
  s.bank.unshift({id: nid(s, 'bank', 'BK'), kind, amount, ref, at: s.clock, matched: false});
  trim(s.bank, LIMITS.bank);
}
function doApprove(s, inv) {
  post(s, `Invoice ${inv.id} to ${customerName(s, inv.customer)}`, [
    {acct: '1100', dr: inv.total, cr: 0}, {acct: '4000', dr: 0, cr: inv.net}, {acct: '2100', dr: 0, cr: inv.tax}], 'invoice');
  inv.status = 'approved';
  inv.approvedAt = s.clock;
}
function doPay(s, inv, amount) {
  post(s, `Payment for ${inv.id}`, [{acct: '1000', dr: amount, cr: 0}, {acct: '1100', dr: 0, cr: amount}], 'payment');
  inv.paid += amount;
  inv.status = inv.paid === inv.total ? 'paid' : 'partial';
  const pid = nid(s, 'pay', 'PY');
  s.payments.unshift({id: pid, invoice: inv.id, amount, at: s.clock});
  trim(s.payments, 60);
  bankTxn(s, 'in', amount, inv.id);
}
/** Keeps the bill list bounded without ever dropping money: the oldest bill of a supplier is folded into its next one. */
function coalesceBills(s) {
  while (s.bills.length > LIMITS.bills * 3) {
    const seen = new Map();
    let merged = false;
    for (let i = s.bills.length - 1; i >= 0 && !merged; i--) {
      const b = s.bills[i];
      if (seen.has(b.supplier)) { const keep = s.bills[seen.get(b.supplier)]; keep.amount += b.amount; keep.paid += b.paid; keep.due = Math.min(keep.due, b.due); keep.po = `${keep.po}+`; s.bills.splice(i, 1); merged = true; }
      else seen.set(b.supplier, i);
    }
    if (!merged) break;
  }
}
/** The first site with room for qty units; throws when none has. */
function pickSite(s, qty) {
  for (const w of WAREHOUSES) if (siteUnits(s, w.id) + qty <= w.capacity) return w.id;
  throw new Error('No site has room for that many units');
}
function doReceive(s, po, qtys) {
  let value = 0;
  po.lines.forEach((l, i) => { const q = qtys[i]; if (q > 0) { const site = pickSite(s, q); l.received += q; addLot(s, l.sku, site, q, l.cost); value += q * l.cost; } });
  post(s, `Goods received for ${po.id}`, [{acct: '1200', dr: value, cr: 0}, {acct: '2000', dr: 0, cr: value}], 'receipt');
  s.bills.unshift({id: nid(s, 'bill', 'BL'), po: po.id, supplier: po.supplier, amount: value, paid: 0, at: s.clock, due: s.clock + 30 * 1440});
  coalesceBills(s);
  po.status = po.lines.every((l) => l.received === l.qty) ? 'received' : 'partial';
  po.receivedAt = s.clock;
}
function makeInvoice(s, order, cogs) {
  const lines = order.lines.map((l) => ({sku: l.sku, desc: (s.products.find((p) => p.sku === l.sku) || {name: l.sku}).name, qty: l.qty, unit: l.price, net: l.qty * l.price}));
  const net = lines.reduce((a, l) => a + l.net, 0);
  const tax = Math.round((net * TAX_BPS) / 10000);
  const terms = (s.customers.find((c) => c.id === order.customer) || {terms: 30}).terms;
  const inv = {id: nid(s, 'inv', 'IN'), customer: order.customer, order: order.id, lines, net, tax, total: net + tax, paid: 0, refunded: 0, status: 'draft', issued: s.clock, due: s.clock + terms * 1440, cogs};
  s.invoices.unshift(inv);
  return inv;
}
function newOrder(s, r) {
  const cust = fx.pick(r, s.customers);
  const n = fx.int(r, 1, 3);
  const skus = new Set();
  const lines = [];
  for (let i = 0; i < n; i++) {
    const p = fx.pick(r, s.products);
    if (skus.has(p.sku)) continue;
    skus.add(p.sku);
    lines.push({sku: p.sku, qty: fx.int(r, 1, 12), price: p.price});
  }
  const order = {id: nid(s, 'so', 'SO'), customer: cust.id, status: 'new', created: s.clock, lines, net: lines.reduce((a, l) => a + l.qty * l.price, 0)};
  s.salesOrders.unshift(order);
  return order;
}
function ship(s, order) {
  let cogs = 0;
  for (const l of order.lines) cogs += consume(s, l.sku, l.qty);
  post(s, `Cost of ${order.id}`, [{acct: '5000', dr: cogs, cr: 0}, {acct: '1200', dr: 0, cr: cogs}], 'shipment');
  order.status = 'shipped';
  order.shippedAt = s.clock;
  makeInvoice(s, order, cogs);
  s.dayAcc.cogs += cogs;
}
function pruneClosed(arr, limit, done) {
  let over = arr.length - limit;
  for (let i = arr.length - 1; i >= 0 && over > 0; i--) if (done(arr[i])) { arr.splice(i, 1); over -= 1; }
}
const pushWin = (arr, v) => { arr.push(v); while (arr.length > LIMITS.window) arr.shift(); };

/* ---------- state ---------- */
const ADJ = ['Cedar', 'Maple', 'Galvanized', 'Brass', 'Oak', 'Steel', 'Pine', 'Copper'];
const ITEM = ['hinge set', 'wood stain', 'rope coil', 'lantern', 'planter box', 'door latch', 'tool belt', 'shelf bracket', 'paint tin', 'garden hose', 'anchor bolt', 'work gloves'];
const CATS = ['Hardware', 'Garden', 'Paint', 'Workwear'];

function createState(seed) {
  const r = fx.rng(`ledgerline:${seed}`);
  const s = {
    step: 0, clock: 0, closedThrough: -1,
    counters: {so: 1000, inv: 1000, po: 1000, pay: 1000, je: 1000, cust: 1000, sup: 1000, ntf: 0, evt: 0, bank: 1000, lot: 1000, bill: 1000, ship: 1000},
    settings: {autoApprove: true, autoPay: false, taxBps: TAX_BPS},
    accounts: Object.fromEntries(ACCOUNTS.map((a) => [a.code, 0])),
    journal: [], events: [], notifications: [], payments: [], bank: [], bills: [], closes: [],
    products: [], lots: [], customers: [], suppliers: [], salesOrders: [], purchaseOrders: [], invoices: [],
    series: {revenue: [], orders: [], cash: []}, daily: [{day: 0, revenue: 0, cogs: 0, orders: 0}], dayAcc: {revenue: 0, cogs: 0, orders: 0}, stepAcc: {revenue: 0, orders: 0},
    presence: [],
  };
  const combos = [];
  for (const a of ADJ) for (const i of ITEM) combos.push(`${a} ${i}`);
  for (let i = 0; i < 24; i++) {
    const name = combos.splice(Math.floor(r() * combos.length), 1)[0];
    const cost = fx.int(r, 200, 9000);
    s.products.push({sku: `HP-${String(101 + i).padStart(4, '0')}`, name, cat: CATS[i % CATS.length], cost, price: Math.round(cost * (1.28 + r() * 0.2)), reorder: fx.int(r, 40, 80), supplier: `SP-${1001 + (i % 5)}`});
  }
  for (let i = 0; i < 5; i++) {
    const c = fx.company(`supplier:${seed}:${i}`);
    s.suppliers.push({id: `SP-${1001 + i}`, name: safeName(c.name), email: `orders@${c.domain}`, leadDays: fx.int(r, 3, 12)});
  }
  uniqueNames(s.suppliers);
  s.counters.sup = 1005;
  for (let i = 0; i < 12; i++) {
    const c = fx.company(`customer:${seed}:${i}`);
    s.customers.push({id: `CU-${1001 + i}`, name: safeName(c.name), email: `accounts@${c.domain}`, creditLimit: fx.int(r, 20, 200) * 100000, terms: [15, 30, 45][i % 3], tier: ['Retail', 'Trade', 'Contract'][i % 3], created: 0});
  }
  uniqueNames(s.customers);
  s.counters.cust = 1012;
  let opening = 0;
  for (const p of s.products) for (const wh of ['HB', 'NP']) { const q = fx.int(r, 60, 220); s.lots.push({id: nid(s, 'lot', 'LT'), sku: p.sku, wh, qty: q, cost: p.cost}); opening += q * p.cost; }
  const cash = 60000000;
  post(s, 'Opening balances', [{acct: '1000', dr: cash, cr: 0}, {acct: '1200', dr: opening, cr: 0}, {acct: '3000', dr: 0, cr: cash + opening}], 'opening');
  s.presence = Array.from({length: 6}, (_, i) => ({name: fx.person(`team:${seed}:${i}`).name, role: ['Sales', 'Warehouse', 'Finance', 'Buyer', 'Support', 'Admin'][i], status: ['online', 'online', 'away', 'online', 'busy', 'offline'][i]}));
  return s;
}

/* ---------- tick ---------- */
function stepOnce(s, seed) {
  const r = fx.rng(`${seed}:${s.step}`);
  const prevClock = s.clock;
  s.step += 1;
  s.clock += STEP_MIN;
  s.stepAcc = {revenue: 0, orders: 0};

  if (r() < 0.55) {
    const o = newOrder(s, r);
    s.stepAcc.revenue += o.net; s.stepAcc.orders += 1; s.dayAcc.revenue += o.net; s.dayAcc.orders += 1;
    log(s, 'order', `New order ${o.id} from ${customerName(s, o.customer)}`);
    if (o.net >= 400000) notify(s, 'order', `Large order ${o.id} from ${customerName(s, o.customer)}`, {screen: 'order', id: o.id});
  }
  const res = new Map();
  for (const p of s.products) res.set(p.sku, reserved(s, p.sku));
  for (const o of s.salesOrders) {
    if (o.status === 'new' && r() < 0.6) {
      const okAll = o.lines.every((l) => onHand(s, l.sku) - (res.get(l.sku) || 0) >= l.qty);
      if (okAll) { o.status = 'picking'; for (const l of o.lines) res.set(l.sku, (res.get(l.sku) || 0) + l.qty); }
      else if (r() < 0.2) log(s, 'stock', `Order ${o.id} is waiting for stock`);
    } else if (o.status === 'picking' && r() < 0.45) {
      for (const l of o.lines) res.set(l.sku, (res.get(l.sku) || 0) - l.qty);
      ship(s, o);
      log(s, 'shipment', `Order ${o.id} shipped`);
    } else if (o.status === 'shipped' && r() < 0.3) { o.status = 'delivered'; }
  }
  for (const inv of s.invoices) {
    if (inv.status === 'draft' && s.settings.autoApprove) doApprove(s, inv);
    else if (isOpen(inv) && r() < 0.1) {
      const bal = balance(inv);
      const amt = r() < 0.7 ? bal : Math.max(1, Math.min(bal, Math.round(bal * 0.4)));
      doPay(s, inv, amt);
      if (inv.status === 'paid' && amt >= 300000) notify(s, 'payment', `Payment cleared: ${inv.id}`, {screen: 'invoice', id: inv.id});
    }
    if (isOpen(inv) && inv.due > prevClock && inv.due <= s.clock) notify(s, 'overdue', `Invoice ${inv.id} is now overdue`, {screen: 'invoice', id: inv.id});
  }
  for (const b of s.bank) if (!b.matched && r() < 0.15) b.matched = true;

  if (s.step % 8 === 0) {
    for (const p of s.products) {
      const open = s.purchaseOrders.some((po) => (po.status === 'sent' || po.status === 'partial') && po.lines.some((l) => l.sku === p.sku && l.received < l.qty));
      if (!open && available(s, p.sku) < p.reorder) {
        const po = {id: nid(s, 'po', 'PO'), supplier: p.supplier, status: 'sent', created: s.clock, lines: [{sku: p.sku, qty: p.reorder * 2, cost: p.cost, received: 0}]};
        s.purchaseOrders.unshift(po);
        notify(s, 'stock', `Low stock on ${p.name}: ${po.id} raised`, {screen: 'product', id: p.sku});
      }
    }
  }
  for (const po of s.purchaseOrders) {
    if ((po.status === 'sent' || po.status === 'partial') && r() < 0.07) {
      const half = r() < 0.4;
      const q = po.lines.map((l) => (half ? Math.ceil((l.qty - l.received) / 2) : l.qty - l.received));
      if (q.some((x) => x > 0)) { doReceive(s, po, q); log(s, 'receipt', `Goods received for ${po.id}`); }
    }
  }
  for (const b of s.bills) {
    const open = b.amount - b.paid;
    if (open > 0 && r() < (s.settings.autoPay ? 0.05 : 0.01) && s.accounts['1000'] - open >= 2000000) {
      post(s, `Bill ${b.id} paid`, [{acct: '2000', dr: open, cr: 0}, {acct: '1000', dr: 0, cr: open}], 'bill');
      b.paid = b.amount; bankTxn(s, 'out', open, b.id);
    }
  }
  if (r() < 0.04) {
    const lot = fx.pick(r, s.lots);
    if (lot && available(s, lot.sku) >= 1) {
      lot.qty -= 1;
      post(s, `Shrinkage on ${lot.sku}`, [{acct: '6100', dr: lot.cost, cr: 0}, {acct: '1200', dr: 0, cr: lot.cost}], 'adjustment');
      s.lots = s.lots.filter((l) => l.qty > 0);
      log(s, 'stock', `Shrinkage recorded on ${lot.sku}`);
    }
  }
  if (r() < 0.15) { const m = fx.pick(r, s.presence); m.status = fx.pick(r, ['online', 'online', 'away', 'busy', 'offline']); }

  pushWin(s.series.revenue, s.stepAcc.revenue);
  pushWin(s.series.orders, s.stepAcc.orders);
  pushWin(s.series.cash, s.accounts['1000']);
  const day = Math.floor(s.clock / 1440);
  const last = s.daily[s.daily.length - 1];
  if (day !== last.day) { s.daily.push({day, revenue: 0, cogs: 0, orders: 0}); while (s.daily.length > LIMITS.daily) s.daily.shift(); }
  const cur = s.daily[s.daily.length - 1];
  cur.revenue += s.stepAcc.revenue; cur.orders += s.stepAcc.orders; cur.cogs += s.dayAcc.cogs; s.dayAcc.cogs = 0;

  pruneClosed(s.salesOrders, LIMITS.orders, (o) => o.status === 'delivered' || o.status === 'cancelled');
  pruneClosed(s.invoices, LIMITS.invoices, (i) => i.status === 'paid' || i.status === 'void' || i.status === 'refunded');
  pruneClosed(s.bank, LIMITS.bank, (b) => b.matched);
  pruneClosed(s.bills, LIMITS.bills, (b) => b.paid >= b.amount);
  pruneClosed(s.purchaseOrders, LIMITS.orders, (p) => p.status === 'received' || p.status === 'cancelled');
}

/**
 * Advances n steps. Deterministic: tick(s, k, a + b) equals tick(tick(s, k, a), k, b). Does not mutate its input.
 * A step the ledger refuses (a balance at its safe limit, or no room in any site) is dropped whole: time passes, a
 * "skipped" event is logged, and tick never throws. A refusal is rare, so no step is cloned up front: steps run in
 * place on one working copy and, only when one throws, that copy is rebuilt by replaying the (deterministic) steps
 * since the last clean checkpoint. The checkpoint starts as the caller's own state, which is never mutated.
 */
function tick(state, seed, n) {
  let s = clone(state);
  let checkpoint = state;
  let sinceCheckpoint = 0;
  const count = Number.isSafeInteger(n) ? Math.max(0, Math.min(n, 5000)) : 0;
  for (let i = 0; i < count; i++) {
    try { stepOnce(s, seed); sinceCheckpoint += 1; } catch (e) {
      s = clone(checkpoint);
      for (let k = 0; k < sinceCheckpoint; k++) stepOnce(s, seed);
      s.step += 1; s.clock += STEP_MIN;
      log(s, 'skipped', `A simulated step was skipped: ${e.message}`);
      checkpoint = clone(s);
      sinceCheckpoint = 0;
    }
  }
  return s;
}

/* ---------- user actions ---------- */
function act(state, fn) {
  const s = clone(state);
  try {
    const out = fn(s);
    if (typeof out === 'string') return fail(state, out);
    return {ok: true, state: s, ...(out || {})};
  } catch (e) { return fail(state, e.message || 'Could not complete the action'); }
}
const find = (arr, id) => arr.find((x) => x.id === id);

function approveInvoice(state, id) {
  return act(state, (s) => {
    const inv = find(s.invoices, id);
    if (!inv) return 'Invoice not found';
    if (inv.status !== 'draft') return 'Only a draft invoice can be approved';
    doApprove(s, inv);
    log(s, 'invoice', `Invoice ${inv.id} approved`);
  });
}
function voidInvoice(state, id) {
  return act(state, (s) => {
    const inv = find(s.invoices, id);
    if (!inv) return 'Invoice not found';
    if (inv.status === 'draft') { inv.status = 'void'; return; }
    if (inv.status !== 'approved' || inv.paid > 0) return 'Only a draft or an unpaid approved invoice can be voided';
    post(s, `Void ${inv.id}`, [{acct: '4000', dr: inv.net, cr: 0}, {acct: '2100', dr: inv.tax, cr: 0}, {acct: '1100', dr: 0, cr: inv.total}], 'void');
    inv.status = 'void';
  });
}
function unapproveInvoice(state, id) {
  return act(state, (s) => {
    const inv = find(s.invoices, id);
    if (!inv) return 'Invoice not found';
    if (inv.status !== 'approved' || inv.paid > 0) return 'Only an unpaid approved invoice can go back to draft';
    post(s, `Approval of ${inv.id} reversed`, [{acct: '4000', dr: inv.net, cr: 0}, {acct: '2100', dr: inv.tax, cr: 0}, {acct: '1100', dr: 0, cr: inv.total}], 'reversal');
    inv.status = 'draft';
  });
}
function removeCustomer(state, id) {
  return act(state, (s) => {
    const c = find(s.customers, id);
    if (!c) return 'Customer not found';
    if (s.salesOrders.some((o) => o.customer === id) || s.invoices.some((i) => i.customer === id)) return 'This customer already has orders or invoices';
    s.customers = s.customers.filter((x) => x.id !== id);
  });
}
function recordPayment(state, id, amount) {
  return act(state, (s) => {
    const inv = find(s.invoices, id);
    if (!inv) return 'Invoice not found';
    if (!isOpen(inv)) return 'This invoice is not open for payment';
    if (!isCents(amount)) return 'Enter a payment in whole cents above zero';
    if (amount > balance(inv)) return 'The payment is larger than the open balance';
    doPay(s, inv, amount);
  });
}
function refundInvoice(state, id) {
  return act(state, (s) => {
    const inv = find(s.invoices, id);
    if (!inv) return 'Invoice not found';
    if (inv.paid <= 0 || inv.refunded > 0 || !(inv.status === 'paid' || inv.status === 'partial')) return 'There is no payment to refund';
    const refund = inv.paid;
    if (s.accounts['1000'] < refund) return 'Not enough cash to refund';
    const allocation = allocate(refund, inv.lines.map((l) => l.net));
    const taxPart = Math.min(refund, Math.round((refund * inv.tax) / inv.total));
    post(s, `Credit note for ${inv.id}`, [{acct: '4000', dr: refund - taxPart, cr: 0}, {acct: '2100', dr: taxPart, cr: 0}, {acct: '1000', dr: 0, cr: refund}], 'refund');
    inv.refunded = refund;
    if (balance(inv) === 0) inv.status = 'refunded';
    bankTxn(s, 'out', refund, inv.id);
    return {refund, allocation};
  });
}
function cancelOrder(state, id) {
  return act(state, (s) => {
    const o = find(s.salesOrders, id);
    if (!o) return 'Order not found';
    if (!canTransition(o.status, 'cancelled')) return `A ${o.status} order cannot be cancelled`;
    o.status = 'cancelled';
  });
}
function advanceOrder(state, id) {
  return act(state, (s) => {
    const o = find(s.salesOrders, id);
    if (!o) return 'Order not found';
    const next = {new: 'picking', picking: 'shipped', shipped: 'delivered'}[o.status];
    if (!next) return `A ${o.status} order cannot move on`;
    if (next === 'picking') { if (!o.lines.every((l) => available(s, l.sku) >= l.qty)) return 'Not enough free stock to start picking'; o.status = 'picking'; }
    else if (next === 'shipped') ship(s, o);
    else o.status = 'delivered';
  });
}
function createPurchaseOrder(state, {supplier, lines}) {
  return act(state, (s) => {
    if (!find(s.suppliers, supplier)) return 'Choose a supplier';
    if (!Array.isArray(lines) || lines.length < 1 || lines.length > 20) return 'Add between 1 and 20 lines';
    const seen = new Set();
    for (const l of lines) {
      if (!l || !s.products.some((p) => p.sku === l.sku) || seen.has(l.sku)) return 'Each line needs a distinct, known product';
      seen.add(l.sku);
      if (!isQty(l.qty)) return 'Quantity must be a whole number above zero';
      if (!isCents(l.cost)) return 'Unit cost must be above zero';
      if (l.qty * l.cost > MAX_CENTS) return 'That line is worth too much: keep quantity times cost under 10 billion dollars';
    }
    const po = {id: nid(s, 'po', 'PO'), supplier, status: 'sent', created: s.clock, lines: lines.map((l) => ({sku: l.sku, qty: l.qty, cost: l.cost, received: 0}))};
    s.purchaseOrders.unshift(po);
    return {id: po.id};
  });
}
function receivePO(state, id, qtys) {
  return act(state, (s) => {
    const po = find(s.purchaseOrders, id);
    if (!po) return 'Purchase order not found';
    if (po.status !== 'sent' && po.status !== 'partial') return 'This purchase order cannot receive goods';
    const q = qtys === undefined ? po.lines.map((l) => l.qty - l.received) : qtys;
    if (!Array.isArray(q) || q.length !== po.lines.length) return 'Enter a quantity for every line';
    for (let i = 0; i < q.length; i++) {
      if (typeof q[i] !== 'number' || !Number.isSafeInteger(q[i]) || q[i] < 0) return 'Quantities must be whole numbers';
      if (q[i] > po.lines[i].qty - po.lines[i].received) return 'You cannot receive more than was ordered';
    }
    if (!q.some((x) => x > 0)) return 'Receive at least one unit';
    doReceive(s, po, q);
  });
}
function cancelPO(state, id) {
  return act(state, (s) => {
    const po = find(s.purchaseOrders, id);
    if (!po) return 'Purchase order not found';
    if (po.status !== 'sent') return 'Only an order with nothing received can be cancelled';
    po.status = 'cancelled';
  });
}
function adjustStock(state, {sku, wh, delta, reason}) {
  return act(state, (s) => {
    const p = s.products.find((x) => x.sku === sku);
    if (!p) return 'Unknown product';
    if (!WAREHOUSES.some((w) => w.id === wh)) return 'Unknown warehouse';
    if (typeof delta !== 'number' || !Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > MAX_QTY) return 'Enter a whole number other than zero';
    if (typeof reason !== 'string' || !reason.trim()) return 'Give a reason';
    if (delta > 0) {
      const cap = WAREHOUSES.find((w) => w.id === wh).capacity;
      if (siteUnits(s, wh) + delta > cap) return 'That site is full: it holds at most ' + cap + ' units';
      addLot(s, sku, wh, delta, p.cost);
      post(s, `Stock gain ${sku}: ${reason.trim().slice(0, 60)}`, [{acct: '1200', dr: delta * p.cost, cr: 0}, {acct: '6100', dr: 0, cr: delta * p.cost}], 'adjustment');
    } else {
      const q = -delta;
      if (onHand(s, sku, wh) < q) return 'That would make stock negative in this warehouse';
      if (available(s, sku) < q) return 'Stock is reserved for orders being picked';
      const cost = consume(s, sku, q, wh);
      post(s, `Stock loss ${sku}: ${reason.trim().slice(0, 60)}`, [{acct: '6100', dr: cost, cr: 0}, {acct: '1200', dr: 0, cr: cost}], 'adjustment');
    }
  });
}
/** Undo of an adjustment: only while the units at that site are exactly what the adjustment left. */
function revertAdjustment(state, {sku, wh, delta, expectedOnHand}) {
  if (onHand(state, sku, wh) !== expectedOnHand) return fail(state, 'The stock has changed since this adjustment, so it was not undone');
  return adjustStock(state, {sku, wh, delta: -delta, reason: 'Undo adjustment'});
}
/** Undo of one toast action. Reverts exactly that action; when the record changed since, it changes nothing and says why. */
function undoAction(state, u) {
  if (!u || typeof u !== 'object') return fail(state, 'Nothing to undo');
  if (u.kind === 'approve') {
    const inv = state.invoices.find((i) => i.id === u.id);
    if (!inv || inv.status !== 'approved' || inv.paid !== 0) return fail(state, 'Nothing to undo: the invoice changed since it was approved');
    return unapproveInvoice(state, u.id);
  }
  if (u.kind === 'adjust') return revertAdjustment(state, {sku: u.sku, wh: u.wh, delta: u.delta, expectedOnHand: u.after});
  if (u.kind === 'customer') {
    const r = removeCustomer(state, u.id);
    return r.ok ? r : fail(state, `Nothing to undo: ${r.error.toLowerCase()}`);
  }
  return fail(state, 'Nothing to undo');
}
function postJournal(state, {memo, lines, period: per}) {
  return act(state, (s) => {
    if (typeof memo !== 'string' || !memo.trim() || memo.length > 120) return 'Add a short memo';
    if (!Array.isArray(lines) || lines.length < 2 || lines.length > 12) return 'An entry needs between 2 and 12 lines';
    let dr = 0, cr = 0;
    for (const l of lines) {
      if (!l || !CODES.has(l.acct)) return 'Unknown account';
      if (CONTROL.has(l.acct)) return 'Receivables, inventory and payables are posted by their own screens';
      const d = l.dr || 0, c = l.cr || 0;
      const okD = d === 0 || isCents(d), okC = c === 0 || isCents(c);
      if (typeof d !== 'number' || typeof c !== 'number' || !okD || !okC) return 'Amounts must be whole cents above zero';
      if ((d > 0) === (c > 0)) return 'Each line is either a debit or a credit';
      dr += d; cr += c;
    }
    if (dr !== cr) return `Debits ${dr} and credits ${cr} must match`;
    const p = per === undefined ? period(s) : per;
    if (!Number.isInteger(p) || p <= s.closedThrough) return 'That period is closed';
    const id = post(s, memo.trim(), lines.map((l) => ({acct: l.acct, dr: l.dr || 0, cr: l.cr || 0})), 'manual', p);
    return {id};
  });
}
function createCustomer(state, {name, email, creditLimit}) {
  return act(state, (s) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 60) return 'Enter a name up to 60 characters';
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email';
    if (typeof creditLimit !== 'number' || !Number.isSafeInteger(creditLimit) || creditLimit < 0 || creditLimit > 1e10) return 'Enter a credit limit in cents';
    const c = {id: nid(s, 'cust', 'CU'), name: name.trim(), email, creditLimit, terms: 30, tier: 'Retail', created: s.clock};
    s.customers.push(c);
    log(s, 'customer', `Customer ${c.name} created`);
    return {id: c.id};
  });
}
function payBill(state, id, amount) {
  return act(state, (s) => {
    const b = find(s.bills, id);
    if (!b) return 'Bill not found';
    const open = b.amount - b.paid;
    const a = amount === undefined ? open : amount;
    if (open <= 0) return 'This bill is already paid';
    if (!isCents(a) || a > open) return 'Enter an amount up to the open balance';
    if (s.accounts['1000'] < a) return 'Not enough cash';
    post(s, `Bill ${b.id} paid`, [{acct: '2000', dr: a, cr: 0}, {acct: '1000', dr: 0, cr: a}], 'bill');
    b.paid += a; bankTxn(s, 'out', a, b.id);
  });
}
function reconcileAll(state) {
  return act(state, (s) => { let n = 0; for (const b of s.bank) if (!b.matched) { b.matched = true; n += 1; } return {count: n}; });
}
function reconcileOne(state, id) {
  return act(state, (s) => { const b = find(s.bank, id); if (!b) return 'Transaction not found'; if (b.matched) return 'Already matched'; b.matched = true; });
}
function closeChecklist(s) {
  const blockers = [];
  const drafts = s.invoices.filter((i) => i.status === 'draft').length;
  const unmatched = s.bank.filter((b) => !b.matched).length;
  if (s.clock - period(s) * PERIOD_MIN < 1440) blockers.push('less than a day has passed in this period');
  if (drafts) blockers.push(`${drafts} draft invoice${drafts === 1 ? '' : 's'} to approve or void`);
  if (unmatched) blockers.push(`${unmatched} bank transaction${unmatched === 1 ? '' : 's'} to reconcile`);
  return blockers;
}
function closeMonth(state) {
  const blockers = closeChecklist(state);
  if (blockers.length) return fail(state, 'The month cannot close yet', {blockers});
  return act(state, (s) => {
    const p = period(s);
    s.closes.unshift({period: p, at: s.clock, net: profitAndLoss(s).net});
    trim(s.closes, 12);
    s.closedThrough = p;
    s.clock = (p + 1) * PERIOD_MIN;
    notify(s, 'close', `Period ${p + 1} is closed`);
  });
}
function markRead(state, id) {
  const s = clone(state);
  for (const n of s.notifications) if (!id || n.id === id) n.read = true;
  return {ok: true, state: s};
}
function setSetting(state, key, value) {
  const s = clone(state);
  if (key in s.settings && typeof value === typeof s.settings[key]) s.settings[key] = value;
  return {ok: true, state: s};
}

module.exports = {
  STEP_MIN, PERIOD_MIN, TAX_BPS, WAREHOUSES, ORDER_STATES, ACCOUNTS, LIMITS, BUCKETS, createState, tick, allocate, canTransition,
  onHand, reserved, available, inventoryValue, siteUnits, openBills, receivables, payables, trialBalance, profitAndLoss, balanceSheet, balance, isOpen, period, customerName, closeChecklist,
  revertAdjustment, undoAction, approveInvoice, unapproveInvoice, removeCustomer, voidInvoice, recordPayment, refundInvoice, cancelOrder, advanceOrder, createPurchaseOrder, receivePO, cancelPO, adjustStock,
  postJournal, createCustomer, payBill, reconcileAll, reconcileOne, closeMonth, markRead, setSetting,
};
