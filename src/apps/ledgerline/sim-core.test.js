const test = require('node:test');
const assert = require('node:assert');
const sim = require('./sim-core');

const SEEDS = ['a', 'harbor', 'pine-7'];

/** Every invariant of the engine. Called after each step of the property tests. */
function check(s, label = '') {
  const m = (msg) => `${label} step ${s.step}: ${msg}`;
  for (const [code, v] of Object.entries(s.accounts)) assert.ok(Number.isSafeInteger(v), m(`account ${code} not an integer`));
  const tb = sim.trialBalance(s);
  assert.strictEqual(tb.debit, tb.credit, m('trial balance'));
  assert.strictEqual(Object.values(s.accounts).reduce((a, b) => a + b, 0), 0, m('accounts sum to zero'));
  for (const je of s.journal) {
    assert.strictEqual(je.lines.reduce((a, l) => a + l.dr, 0), je.lines.reduce((a, l) => a + l.cr, 0), m(`entry ${je.id} unbalanced`));
  }
  for (const l of s.lots) assert.ok(l.qty > 0 && Number.isInteger(l.qty), m(`lot ${l.id} qty ${l.qty}`));
  for (const p of s.products) assert.ok(sim.onHand(s, p.sku) >= sim.reserved(s, p.sku), m(`reserved exceeds stock for ${p.sku}`));
  assert.strictEqual(sim.inventoryValue(s), s.accounts['1200'], m('inventory valuation vs ledger'));
  const ar = sim.receivables(s);
  assert.strictEqual(ar.buckets.reduce((a, b) => a + b.amount, 0), ar.total, m('aging buckets sum'));
  assert.strictEqual(ar.total, s.accounts['1100'], m('AR vs ledger'));
  const ap = sim.payables(s);
  assert.strictEqual(ap.total, 0 - s.accounts['2000'], m('AP vs ledger'));
  assert.ok(s.accounts['1000'] >= 0, m('cash negative'));
  for (const o of s.salesOrders) assert.ok(sim.ORDER_STATES.includes(o.status), m('order state'));
  for (const i of s.invoices) assert.ok(i.paid >= 0 && i.paid <= i.total, m(`invoice ${i.id} paid`));
  assert.ok(s.journal.length <= sim.LIMITS.journal && s.events.length <= sim.LIMITS.events && s.notifications.length <= sim.LIMITS.notifications);
}

test('createState is deterministic and balanced', () => {
  assert.deepStrictEqual(sim.createState('x'), sim.createState('x'));
  check(sim.createState('x'));
});

test('tick(s, seed, a+b) equals tick(tick(s, seed, a), seed, b)', () => {
  const s0 = sim.createState('d');
  assert.deepStrictEqual(sim.tick(s0, 'd', 40), sim.tick(sim.tick(s0, 'd', 25), 'd', 15));
});

test('tick does not mutate its input', () => {
  const s0 = sim.createState('m');
  const copy = JSON.stringify(s0);
  sim.tick(s0, 'm', 30);
  assert.strictEqual(JSON.stringify(s0), copy);
});

test('invariants hold for every step over several seeds', () => {
  for (const seed of SEEDS) {
    let s = sim.createState(seed);
    for (let i = 0; i < 600; i++) { s = sim.tick(s, seed, 1); check(s, seed); }
    assert.ok(s.counters.so > 1000 && s.counters.inv > 1000, 'the simulation produced activity');
  }
});

test('ids come from monotonic counters and never repeat', () => {
  let s = sim.createState('ids');
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    s = sim.tick(s, 'ids', 1);
    for (const o of s.salesOrders) seen.add(o.id);
  }
  const nums = [...seen].map((id) => Number(id.split('-')[1]));
  assert.strictEqual(new Set(nums).size, nums.length);
  assert.ok(s.counters.so >= Math.max(...nums), 'counter at or ahead of the largest id');
  const before = s.counters.so;
  s = sim.tick(s, 'ids', 50);
  assert.ok(s.counters.so >= before);
});

test('order state machine allows only legal transitions', () => {
  assert.ok(sim.canTransition('new', 'picking') && sim.canTransition('picking', 'shipped') && sim.canTransition('shipped', 'delivered'));
  assert.ok(!sim.canTransition('delivered', 'new') && !sim.canTransition('new', 'shipped') && !sim.canTransition('cancelled', 'picking') && !sim.canTransition('shipped', 'cancelled'));
  let s = sim.createState('sm');
  const last = new Map();
  for (let i = 0; i < 400; i++) {
    s = sim.tick(s, 'sm', 1);
    for (const o of s.salesOrders) {
      const prev = last.get(o.id);
      if (prev && prev !== o.status) assert.ok(sim.canTransition(prev, o.status), `${o.id}: ${prev} -> ${o.status}`);
      last.set(o.id, o.status);
    }
  }
});

test('approving an invoice posts receivable, revenue and tax; double approval is refused', () => {
  let s = sim.createState('inv');
  s.settings.autoApprove = false;
  for (let i = 0; i < 300 && !s.invoices.some((x) => x.status === 'draft'); i++) s = sim.tick(s, 'inv', 1);
  const inv = s.invoices.find((x) => x.status === 'draft');
  assert.ok(inv, 'a draft exists');
  const ar0 = s.accounts['1100'];
  const r = sim.approveInvoice(s, inv.id);
  assert.ok(r.ok);
  assert.strictEqual(r.state.accounts['1100'], ar0 + inv.total);
  check(r.state);
  assert.strictEqual(sim.approveInvoice(r.state, inv.id).ok, false);
});

test('payments: partial, full, overpayment and bad amounts', () => {
  let s = sim.createState('pay');
  s.settings.autoApprove = true;
  for (let i = 0; i < 300 && !s.invoices.some((x) => x.status === 'approved'); i++) s = sim.tick(s, 'pay', 1);
  const inv = s.invoices.find((x) => x.status === 'approved');
  assert.ok(inv);
  for (const bad of [0, -5, NaN, Infinity, 1e999, 1.5, inv.total + 1, '12']) assert.strictEqual(sim.recordPayment(s, inv.id, bad).ok, false, String(bad));
  let r = sim.recordPayment(s, inv.id, 1);
  assert.ok(r.ok); check(r.state);
  r = sim.recordPayment(r.state, inv.id, inv.total - 1);
  assert.ok(r.ok);
  assert.strictEqual(r.state.invoices.find((x) => x.id === inv.id).status, 'paid');
  check(r.state);
});

test('refund returns exactly the amount paid and puts the rounding remainder on the last line', () => {
  let s = sim.createState('ref');
  for (let i = 0; i < 400 && !s.invoices.some((x) => x.status === 'approved' && x.lines.length > 1); i++) s = sim.tick(s, 'ref', 1);
  const inv = s.invoices.find((x) => x.status === 'approved' && x.lines.length > 1);
  assert.ok(inv);
  assert.strictEqual(sim.refundInvoice(s, inv.id).ok, false, 'nothing paid yet');
  const amount = Math.min(1001, inv.total);
  const paid = sim.recordPayment(s, inv.id, amount);
  const r = sim.refundInvoice(paid.state, inv.id);
  assert.ok(r.ok);
  assert.strictEqual(r.refund, amount);
  assert.strictEqual(r.allocation.reduce((a, b) => a + b, 0), r.refund);
  assert.strictEqual(sim.refundInvoice(r.state, inv.id).ok, false, 'second refund refused');
  check(r.state);
});

test('allocate puts the remainder on the last line', () => {
  assert.deepStrictEqual(sim.allocate(100, [1, 1, 1]), [33, 33, 34]);
  assert.strictEqual(sim.allocate(7, [3, 3, 3]).reduce((x, y) => x + y, 0), 7);
});

test('receiving a PO adds stock at cost and a payable; over-receiving is refused', () => {
  let s = sim.createState('po');
  const r0 = sim.createPurchaseOrder(s, {supplier: s.suppliers[0].id, lines: [{sku: s.products[0].sku, qty: 10, cost: 1250}]});
  assert.ok(r0.ok); s = r0.state;
  const po = s.purchaseOrders.find((p) => p.id === r0.id);
  const stock = sim.onHand(s, po.lines[0].sku);
  assert.strictEqual(sim.receivePO(s, po.id, [11]).ok, false, 'over receive');
  assert.strictEqual(sim.receivePO(s, po.id, [-1]).ok, false);
  const r = sim.receivePO(s, po.id, [4]);
  assert.ok(r.ok); check(r.state);
  assert.strictEqual(sim.onHand(r.state, po.lines[0].sku), stock + 4);
  const r2 = sim.receivePO(r.state, po.id);
  assert.ok(r2.ok); check(r2.state);
  assert.strictEqual(r2.state.purchaseOrders.find((p) => p.id === po.id).status, 'received');
  assert.strictEqual(sim.receivePO(r2.state, po.id).ok, false, 'already received');
});

test('stock adjustments cannot create negative stock', () => {
  const s = sim.createState('adj');
  const sku = s.products[0].sku;
  const have = sim.onHand(s, sku);
  assert.strictEqual(sim.adjustStock(s, {sku, wh: 'HB', delta: -(have + 1), reason: 'count'}).ok, false);
  for (const bad of [NaN, Infinity, 1e999, 0, 2.5]) assert.strictEqual(sim.adjustStock(s, {sku, wh: 'HB', delta: bad, reason: 'x'}).ok, false, String(bad));
  const up = sim.adjustStock(s, {sku, wh: 'HB', delta: 5, reason: 'found'});
  assert.ok(up.ok); check(up.state);
  const down = sim.adjustStock(up.state, {sku, wh: 'HB', delta: -5, reason: 'count'});
  assert.ok(down.ok); check(down.state);
});

test('journal entries must balance, be positive integers and respect the closed period', () => {
  const s = sim.createState('je');
  const ok = sim.postJournal(s, {memo: 'Accrue rent', lines: [{acct: '6000', dr: 5000, cr: 0}, {acct: '3000', dr: 0, cr: 5000}]});
  assert.ok(ok.ok); check(ok.state);
  const bad = [
    [{acct: '6000', dr: 5000, cr: 0}, {acct: '3000', dr: 0, cr: 4999}],
    [{acct: '6000', dr: NaN, cr: 0}, {acct: '3000', dr: 0, cr: NaN}],
    [{acct: '6000', dr: 1e999, cr: 0}, {acct: '3000', dr: 0, cr: 1e999}],
    [{acct: '9999', dr: 100, cr: 0}, {acct: '3000', dr: 0, cr: 100}],
    [{acct: '6000', dr: -100, cr: 0}, {acct: '3000', dr: 0, cr: -100}],
    [{acct: '6000', dr: 100, cr: 100}],
    [],
    [{acct: '6000', dr: 100, cr: 0}, {acct: '1200', dr: 0, cr: 100}],
    [{acct: '6000', dr: 100, cr: 0}, {acct: '2000', dr: 0, cr: 100}],
  ];
  for (const lines of bad) assert.strictEqual(sim.postJournal(s, {memo: 'x', lines}).ok, false, JSON.stringify(lines));
});

test('closing the month needs a clean checklist, locks the period and moves the clock on', () => {
  let s = sim.createState('close');
  s.settings.autoApprove = false;
  for (let i = 0; i < 200 && !s.invoices.some((x) => x.status === 'draft'); i++) s = sim.tick(s, 'close', 1);
  const blocked = sim.closeMonth(s);
  assert.strictEqual(blocked.ok, false);
  assert.ok(blocked.blockers.length > 0);
  for (const i of s.invoices.filter((x) => x.status === 'draft')) s = sim.approveInvoice(s, i.id).state;
  s = sim.reconcileAll(s).state;
  const r = sim.closeMonth(s);
  assert.ok(r.ok, JSON.stringify(r.blockers));
  const closed = r.state.closedThrough;
  assert.ok(closed >= 0);
  assert.ok(r.state.clock > s.clock);
  assert.strictEqual(sim.postJournal(r.state, {memo: 'late', period: closed, lines: [{acct: '6000', dr: 1, cr: 0}, {acct: '3000', dr: 0, cr: 1}]}).ok, false);
  check(r.state);
});

test('creating a customer uses the counter and rejects bad input', () => {
  const s = sim.createState('cu');
  const a = sim.createCustomer(s, {name: 'Birch Row Hardware', email: 'ap@birchrow.example.com', creditLimit: 500000});
  const b = sim.createCustomer(a.state, {name: 'Birch Row Hardware', email: 'ap@birchrow.example.com', creditLimit: 500000});
  assert.ok(a.ok && b.ok && a.id !== b.id);
  for (const bad of [{name: '', email: 'a@example.com', creditLimit: 1}, {name: 'X', email: 'nope', creditLimit: 1}, {name: 'X', email: 'a@example.com', creditLimit: NaN}, {name: 'X', email: 'a@example.com', creditLimit: 1e999}]) {
    assert.strictEqual(sim.createCustomer(s, bad).ok, false);
  }
});

test('a random mix of user actions and ticks never breaks an invariant', () => {
  for (const seed of SEEDS) {
    let s = sim.createState(seed);
    const r = require('../_shared/fixtures-core').rng(`fuzz:${seed}`);
    const junk = [NaN, Infinity, -Infinity, 1e999, -1, 0, 0.5, '9', null, undefined, 1e15];
    const pickJunk = () => junk[Math.floor(r() * junk.length)];
    for (let i = 0; i < 500; i++) {
      s = sim.tick(s, seed, 1 + Math.floor(r() * 3));
      const k = Math.floor(r() * 9);
      const inv = s.invoices[Math.floor(r() * s.invoices.length)];
      const po = s.purchaseOrders[Math.floor(r() * s.purchaseOrders.length)];
      const p = s.products[Math.floor(r() * s.products.length)];
      let res;
      if (k === 0 && inv) res = sim.approveInvoice(s, inv.id);
      else if (k === 1 && inv) res = sim.recordPayment(s, inv.id, r() < 0.5 ? pickJunk() : 1 + Math.floor(r() * inv.total));
      else if (k === 2 && po) res = sim.receivePO(s, po.id, po.lines.map(() => (r() < 0.3 ? pickJunk() : Math.floor(r() * 5))));
      else if (k === 3) res = sim.adjustStock(s, {sku: p.sku, wh: 'HB', delta: r() < 0.3 ? pickJunk() : Math.floor(r() * 21) - 10, reason: 'fuzz'});
      else if (k === 4 && inv) res = sim.refundInvoice(s, inv.id);
      else if (k === 5 && inv) res = sim.voidInvoice(s, inv.id);
      else if (k === 6) res = sim.payBill(s, (s.bills[0] || {}).id, r() < 0.3 ? pickJunk() : undefined);
      else if (k === 7) res = sim.reconcileAll(s);
      else if (k === 8 && s.salesOrders.length) res = sim.cancelOrder(s, s.salesOrders[Math.floor(r() * s.salesOrders.length)].id);
      if (res && res.ok) s = res.state;
      check(s, `${seed}#${i}`);
    }
  }
});

test('long runs stay bounded', () => {
  let s = sim.createState('big');
  for (let i = 0; i < 4000; i += 100) s = sim.tick(s, 'big', 100);
  assert.ok(s.salesOrders.length <= sim.LIMITS.orders && s.invoices.length <= sim.LIMITS.invoices && s.bank.length <= sim.LIMITS.bank);
  assert.ok(s.series.revenue.length <= sim.LIMITS.window);
  check(s);
});

test('undoing an approval restores the draft and refuses once the invoice has a payment', () => {
  let s = sim.createState('undo');
  s.settings.autoApprove = false;
  for (let i = 0; i < 300 && !s.invoices.some((x) => x.status === 'draft'); i++) s = sim.tick(s, 'undo', 1);
  const inv = s.invoices.find((x) => x.status === 'draft');
  const before = JSON.stringify(s.accounts);
  const a = sim.approveInvoice(s, inv.id);
  const u = sim.unapproveInvoice(a.state, inv.id);
  assert.ok(u.ok);
  assert.strictEqual(JSON.stringify(u.state.accounts), before);
  check(u.state);
  const paid = sim.recordPayment(sim.approveInvoice(s, inv.id).state, inv.id, 1);
  assert.strictEqual(sim.unapproveInvoice(paid.state, inv.id).ok, false);
});

test('a new customer can be removed until it has activity', () => {
  const s = sim.createState('rm');
  const a = sim.createCustomer(s, {name: 'Alder Yard Supply', email: 'ap@alderyard.example.com', creditLimit: 100000});
  assert.ok(sim.removeCustomer(a.state, a.id).ok);
  assert.strictEqual(sim.removeCustomer(a.state, 'CU-0').ok, false);
});
