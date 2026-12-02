/*
 * The 17 integrity invariants of the study (section 8.3), asserted over EVERY tenant of the default window.
 * The checks are written independently of queries.js and generate.js (own hours, overlap, rounding and replay code), so a
 * rule that is wrong in the generator is not silently re-derived here.
 */
const test = require('node:test');
const assert = require('node:assert');
const m = require('./model');
const q = require('./queries');
const {generateAll} = require('./generate');

const world = generateAll({});
const tenants = Object.values(world.tenants);
const H = 3600000;
const DAY = 86400000;
const each = (fn) => { for (const ds of tenants) fn(ds, ds.shops[0].slug); };
const fmts = new Map();
const fmt = (kind, tz) => {
  const k = `${kind}|${tz}`;
  if (!fmts.has(k)) fmts.set(k, kind === 'day' ? new Intl.DateTimeFormat('en-CA', {timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'}) : new Intl.DateTimeFormat('en-GB', {timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit'}));
  return fmts.get(k);
};
const ymd = (tz, ms) => fmt('day', tz).format(ms);
const hm = (tz, ms) => { const p = fmt('time', tz).formatToParts(ms); return Number(p[0].value) * 60 + Number(p[2].value); };
const groupBy = (list, f) => { const g = new Map(); for (const x of list) { const k = f(x); (g.get(k) || g.set(k, []).get(k)).push(x); } return g; };
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
const halfUp = (n, d) => Math.floor((2 * n + d) / (2 * d));

test('the six tenants exist with the study volumes', () => {
  assert.deepStrictEqual(world.order, ['old-mill', 'neon-fade', 'gilded-chair', 'corner-cuts', 'beard-blade-lab', 'studio-nine']);
  assert.strictEqual(sum(tenants, (ds) => ds.memberships.filter((x) => x.roles.includes('barber')).length), 25);
  assert.strictEqual(sum(tenants, (ds) => ds.customers.length), 900);
});

// ---- 1 referential integrity
test('inv 1: every foreign key of every table resolves, ids are unique', () => {
  const seenAll = new Set();
  each((ds) => {
    for (const e of m.ENTITIES) assert.ok(Array.isArray(ds[e.key]), `${e.key} is a table`);
    const ids = {};
    for (const e of m.ENTITIES) {
      ids[e.key] = new Set(ds[e.key].map((r) => r.id));
      assert.strictEqual(ids[e.key].size, ds[e.key].length, `${e.key} ids unique`);
      for (const id of ids[e.key]) { assert.ok(!seenAll.has(id), `id ${id} unique across tenants`); seenAll.add(id); }
    }
    for (const [t, field, target, nullable, isArray] of m.FOREIGN_KEYS) {
      for (const row of ds[t]) {
        const v = row[field];
        if (v === null || v === undefined) { assert.ok(nullable, `${t}.${field} of ${row.id} is missing`); continue; }
        for (const one of isArray ? v : [v]) assert.ok(ids[target].has(one), `${t}.${field} of ${row.id} -> ${one} not in ${target}`);
      }
    }
  });
});

// ---- 2 no overlap, 3 hours
test('inv 2: no overlapping active appointments per barber, per chair and per basin', () => {
  each((ds) => {
    for (const key of ['membershipId', 'chairId', 'basinId']) {
      const act = ds.appointments.filter((a) => m.isActive(a.status) && a[key]);
      for (const [res, list] of groupBy(act, (a) => a[key])) {
        list.sort((a, b) => a.startMs - b.startMs);
        for (let i = 1; i < list.length; i++) assert.ok(list[i].startMs >= list[i - 1].endMs, `${key} ${res}: ${list[i - 1].id} overlaps ${list[i].id}`);
      }
    }
  });
});

test('inv 3: every appointment sits inside shop hours and the barber work slot, outside time off and holidays', () => {
  each((ds) => {
    const tz = ds.shops[0].tz;
    const hol = new Set(ds.holidays.filter((h) => h.closed).map((h) => h.dayKey));
    const hours = groupBy(ds.businessHours, (h) => h.weekday);
    const slots = groupBy(ds.workScheduleSlots, (s) => `${s.membershipId}|${s.weekday}`);
    const off = groupBy(ds.timeOff, (t) => t.membershipId);
    for (const a of ds.appointments) {
      const day = ymd(tz, a.startMs);
      assert.strictEqual(a.dayKey, day, `${a.id} dayKey`);
      assert.ok(!hol.has(day), `${a.id} on holiday ${day}`);
      const wd = new Date(`${day}T12:00:00Z`).getUTCDay();
      const s0 = hm(tz, a.startMs);
      const s1 = s0 + (a.endMs - a.startMs) / 60000;
      assert.strictEqual(ymd(tz, a.endMs - 1), day, `${a.id} crosses midnight`);
      const inShop = (hours.get(wd) || []).some((h) => h.intervals.some((i) => s0 >= i.startMin && s1 <= i.endMin));
      const inSlot = (slots.get(`${a.membershipId}|${wd}`) || []).some((x) => s0 >= x.startMin && s1 <= x.endMin && (!x.validFrom || day >= x.validFrom) && (!x.validTo || day <= x.validTo));
      assert.ok(inShop && inSlot, `${a.id} ${day} ${s0}-${s1} outside hours (shop ${inShop}, slot ${inSlot})`);
      for (const t of off.get(a.membershipId) || []) assert.ok(a.endMs <= t.startMs || a.startMs >= t.endMs, `${a.id} inside time off ${t.id}`);
    }
    for (const t of ds.timeOff) assert.ok(m.TIME_OFF_REASONS.includes(t.reason) && t.endMs > t.startMs, t.id);
    assert.ok(ds.holidays.filter((h) => h.dayKey >= ds.meta.fromDay && h.dayKey <= ds.meta.toDay).length >= 6, 'at least 6 holidays in the window');
  });
});

// ---- 4 status machine
test('inv 4: legal transitions in every history, done is never followed by cancelled, timestamps are consistent', () => {
  each((ds) => {
    const hist = groupBy(ds.statusHistory, (h) => h.appointmentId);
    const pays = groupBy(ds.payments.filter((p) => p.appointmentId), (p) => p.appointmentId);
    for (const a of ds.appointments) {
      const h = (hist.get(a.id) || []).sort((x, y) => x.at - y.at || x.seq - y.seq);
      assert.ok(h.length >= 1, `${a.id} has history`);
      assert.ok(m.INITIAL_STATUSES.includes(h[0].status), `${a.id} starts ${h[0].status}`);
      for (let i = 1; i < h.length; i++) {
        assert.ok(m.canTransition(h[i - 1].status, h[i].status), `${a.id}: ${h[i - 1].status} -> ${h[i].status}`);
        assert.ok(h[i].at >= h[i - 1].at, `${a.id} history time order`);
        assert.ok(!(h[i - 1].status === 'done' && h[i].status === 'cancelled'));
      }
      assert.strictEqual(h[h.length - 1].status, a.status, `${a.id} last history is the status`);
      if (a.status === 'done') { assert.ok(a.startedAt <= a.finishedAt, `${a.id} started after finished`); assert.ok(a.finishedAt > 0); }
      if (a.status === 'in_service') assert.ok(!a.finishedAt, `${a.id} in service but finished`);
      if (a.status === 'no_show') assert.ok(m.NO_SHOW_KINDS.includes(a.noShowKind), a.id);
      const p = pays.get(a.id) || [];
      assert.strictEqual(p.length, a.status === 'done' ? 1 : 0, `${a.id} (${a.status}) payments`);
    }
  });
});

// ---- 5 money
test('inv 5: money is always an integer minor unit and no symbol is stored', () => {
  const MONEY_KEY = /(Cents|Bps)$|^cents$/;
  let seen = 0;
  const walk = (v, path) => {
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${path}[${i}]`)); return; }
    if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) { if (typeof x === 'number' && MONEY_KEY.test(k)) { seen += 1; assert.ok(Number.isSafeInteger(x), `${path}.${k} = ${x}`); } else walk(x, `${path}.${k}`); } return; }
    if (typeof v === 'string') assert.ok(!/[$]\s?\d|\d\s?[$]/.test(v), `${path} looks like a priced string: ${v}`);
  };
  each((ds, slug) => walk(ds, slug));
  assert.ok(seen > 100000, `scanned ${seen} money fields`);
  each((ds) => { for (const s of ds.shops) assert.ok(/^[A-Z]{3}$/.test(s.currency)); });
});

test('inv 6: items add up to the total, payments split and reconcile to the cent per appointment and per payout', () => {
  each((ds) => {
    const items = groupBy(ds.appointmentItems, (i) => i.appointmentId);
    const lines = groupBy(ds.paymentLines, (l) => l.paymentId);
    const refunds = groupBy(ds.refunds, (r) => r.paymentId);
    const tips = groupBy(ds.tips, (t) => t.paymentId);
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    for (const a of ds.appointments) {
      const it = items.get(a.id) || [];
      assert.ok(it.length >= 1, `${a.id} items`);
      assert.strictEqual(sum(it, (i) => i.priceCentsSnapshot), a.totalCents, `${a.id} total`);
      assert.strictEqual(sum(it, (i) => i.durationMinSnapshot), (a.endMs - a.startMs) / 60000, `${a.id} duration`);
    }
    for (const p of ds.payments) {
      assert.strictEqual(p.amountCents, p.billCents + p.tipCents, `${p.id} amount`);
      const ls = lines.get(p.id) || [];
      assert.strictEqual(sum(ls, (l) => l.amountCents), p.amountCents, `${p.id} lines`);
      assert.strictEqual(sum(ls, (l) => l.providerFeeCents), p.providerFeeCents, `${p.id} fee split`);
      for (const l of ls) assert.ok(l.amountCents > 0 && l.providerFeeCents >= 0 && l.providerFeeCents <= l.amountCents, l.id);
      const tip = (tips.get(p.id) || [])[0];
      assert.strictEqual(tip ? tip.cents : 0, p.tipCents);
      assert.strictEqual(sum(ls.filter((l) => l.kind === 'tip'), (l) => l.amountCents), p.tipCents);
      assert.ok(p.settledAt >= (p.paidAt || 0) && p.payoutAt >= p.settledAt, `${p.id} dates`);
      if (p.method === 'split') { assert.ok(p.tenders.length >= 2 && sum(p.tenders, (t) => t.amountCents) === p.amountCents, `${p.id} tenders`); }
      else assert.ok(m.TENDER_METHODS.includes(p.method) && !p.tenders, p.id);
      const rf = sum(refunds.get(p.id) || [], (r) => r.cents);
      assert.ok(rf <= p.billCents, `${p.id} refunds exceed the bill`);
      for (const r of refunds.get(p.id) || []) assert.ok(r.reason && r.reason.length > 0 && r.cents > 0 && r.at >= p.settledAt, r.id);
      assert.strictEqual(p.status, rf === 0 ? (p.settledAt > world.nowMs ? 'pending' : 'settled') : rf === p.billCents ? 'refunded' : 'partially_refunded', `${p.id} status`);
      if (p.appointmentId) {
        const a = apt.get(p.appointmentId);
        assert.strictEqual(p.billCents, a.totalCents, `${p.id} bill vs total`);
        assert.ok(p.depositAppliedCents <= p.billCents, p.id);
      }
    }
    const byPayout = groupBy(ds.paymentLines, (l) => l.payoutId);
    const payoutDay = new Map(ds.payouts.map((x) => [x.id, x]));
    const pay = new Map(ds.payments.map((p) => [p.id, p]));
    for (const po of ds.payouts) {
      const ls = byPayout.get(po.id) || [];
      assert.strictEqual(po.grossCents, sum(ls, (l) => l.amountCents), `${po.id} gross`);
      assert.strictEqual(po.providerFeeCents, sum(ls, (l) => l.providerFeeCents), `${po.id} fees`);
      assert.strictEqual(po.netCents, po.grossCents - po.providerFeeCents - po.platformFeeCents, `${po.id} net`);
      for (const l of ls) assert.ok((l.membershipId || null) === po.membershipId);
      for (const l of ls) assert.ok(ymd(ds.shops[0].tz, pay.get(l.paymentId).settledAt) <= po.payoutDay, `${po.id} paid before settle`);
    }
    for (const l of ds.paymentLines) assert.ok(payoutDay.has(l.payoutId));
    assert.deepStrictEqual(q.reconcilePayouts(ds).problems, []);
    assert.strictEqual(sum(ds.payouts, (x) => x.grossCents), sum(ds.payments, (p) => p.amountCents));
  });
});

// ---- 7 commission preview
test('inv 7: commission preview has one line per paid appointment, tip excluded, refunds reverse, closed periods are frozen', () => {
  each((ds) => {
    const paid = new Map(ds.payments.filter((p) => p.appointmentId).map((p) => [p.appointmentId, p]));
    const refunds = groupBy(ds.refunds, (r) => r.paymentId);
    const lines = groupBy(ds.commissionLines, (l) => l.appointmentId);
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    const rules = groupBy(ds.commissionRules, (r) => r.membershipId);
    for (const a of ds.appointments) {
      const ls = lines.get(a.id) || [];
      assert.strictEqual(ls.length, paid.has(a.id) ? 1 : 0, `${a.id} commission lines`);
      if (!ls.length) continue;
      const p = paid.get(a.id);
      const l = ls[0];
      assert.strictEqual(l.baseCents, a.totalCents);
      assert.ok(p.tipCents === 0 || l.baseCents !== p.amountCents, 'tip is not in the base');
      assert.strictEqual(l.refundedCents, sum(refunds.get(p.id) || [], (r) => r.cents));
      assert.strictEqual(l.rateBps, rules.get(a.membershipId)[0].percentBps);
      assert.strictEqual(l.commissionCents, halfUp((l.baseCents - l.refundedCents) * l.rateBps, 10000));
      assert.strictEqual(l.estimate, true);
    }
    for (const pe of ds.commissionPeriods) {
      assert.strictEqual(pe.estimate, true);
      const ls = ds.commissionLines.filter((l) => l.periodId === pe.id);
      for (const l of ls) { const a = apt.get(l.appointmentId); assert.ok(a.dayKey >= pe.startDay && a.dayKey <= pe.endDay, l.id); }
      if (pe.status === 'closed') {
        assert.ok(pe.closedAt > m.endOfLocalDay(ds.shops[0].tz, pe.endDay) && pe.closedAt <= world.nowMs, `${pe.id} closes after it ends`);
        assert.deepStrictEqual(pe.frozen, {lineCount: ls.length, baseCents: sum(ls, (l) => l.baseCents - l.refundedCents), commissionCents: sum(ls, (l) => l.commissionCents)});
        assert.ok(!ls.some((l) => { const p = paid.get(l.appointmentId); return (refunds.get(p.id) || []).some((r) => r.at > pe.closedAt); }), 'a refund after closing would change a frozen period');
      } else assert.strictEqual(pe.status, 'preview');
      assert.deepStrictEqual(q.reconcileCommission(ds, pe.id).problems, []);
    }
    for (const r of ds.commissionRules) if (r.employment === 'chair_renter') assert.ok(r.chairRentCents > 0);
  });
});

// ---- 8 snapshots, 9 price chain
test('inv 8: items are snapshots; changing the catalogue leaves booked prices and totals untouched', () => {
  each((ds) => {
    const svc = new Map(ds.services.map((s) => [s.id, s]));
    for (const i of ds.appointmentItems.slice(0, 2000)) { assert.ok(typeof i.nameSnapshot === 'string' && Number.isSafeInteger(i.priceCentsSnapshot) && !('priceCents' in i), i.id); }
    const before = JSON.stringify(ds.appointmentItems);
    for (const s of svc.values()) { s.priceCents += 777; s.durationMin += 15; s.name += ' (changed)'; }
    const items = groupBy(ds.appointmentItems, (i) => i.appointmentId);
    for (const a of ds.appointments) assert.strictEqual(sum(items.get(a.id), (i) => i.priceCentsSnapshot), a.totalCents);
    assert.strictEqual(JSON.stringify(ds.appointmentItems), before);
    for (const s of svc.values()) { s.priceCents -= 777; s.durationMin -= 15; s.name = s.name.replace(' (changed)', ''); }
  });
});

test('inv 9: one winning rule per item, rules need an end date, club items are free and consume at done only', () => {
  each((ds) => {
    for (const r of ds.priceRules) { assert.ok(r.validTo && r.validTo >= r.validFrom, `${r.id} dates`); assert.deepStrictEqual(q.validatePriceRule(r), []); }
    const rules = new Map(ds.priceRules.map((r) => [r.id, r]));
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    const usage = groupBy(ds.clubUsage, (u) => u.appointmentId);
    const tz = ds.shops[0].tz;
    let ruleItems = 0;
    for (const i of ds.appointmentItems) {
      const a = apt.get(i.appointmentId);
      if (i.source === 'club') {
        assert.strictEqual(i.priceCentsSnapshot, 0);
        const u = usage.get(a.id) || [];
        assert.strictEqual(u.length, a.status === 'done' ? 1 : 0, `${a.id} club usage vs status ${a.status}`);
      }
      if (i.source === 'rule') {
        ruleItems += 1;
        const r = rules.get(i.ruleId);
        const wd = new Date(`${a.dayKey}T12:00:00Z`).getUTCDay();
        const mins = hm(tz, a.startMs);
        assert.ok(a.dayKey >= r.validFrom && a.dayKey <= r.validTo && (!r.weekdays.length || r.weekdays.includes(wd)) && mins >= r.fromMin && mins < r.toMin, `${i.id} rule does not apply`);
        for (const o of ds.priceRules) {
          const applies = a.dayKey >= o.validFrom && a.dayKey <= o.validTo && (!o.weekdays.length || o.weekdays.includes(wd)) && mins >= o.fromMin && mins < o.toMin && (!o.serviceIds.length || o.serviceIds.includes(i.serviceId));
          if (applies) assert.ok(o.priority <= r.priority, `${i.id}: a higher priority rule also applies`);
        }
      } else assert.strictEqual(i.ruleId, null);
    }
    for (const u of ds.clubUsage) assert.strictEqual(apt.get(u.appointmentId).status, 'done');
    for (const b of ds.bundleBalances) {
      const bundle = ds.bundles.find((x) => x.id === b.bundleId);
      const used = ds.appointmentItems.filter((i) => i.source === 'bundle' && apt.get(i.appointmentId).customerId === b.customerId && i.serviceId === bundle.serviceId && m.isActive(apt.get(i.appointmentId).status)).length;
      assert.ok(b.remaining >= 0 && bundle.quantity - b.remaining === used, `${b.id} balance ${b.remaining} vs ${used}`);
    }
    assert.ok(ds.priceRules.length >= 1, 'every tenant has price rules');
    assert.ok(ruleItems >= 40, `${ds.shops[0].slug} sells items through a price rule (${ruleItems})`);
  });
});

// ---- 10 cancellation
test('inv 10: cancellation fees follow the policy version, notice, caps and the clean-history waiver', () => {
  each((ds) => {
    const pol = new Map(ds.cancellationPolicies.map((p) => [p.version, p]));
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    const fees = new Map(ds.appointmentFees.map((f) => [f.appointmentId, f]));
    const hist = groupBy(ds.statusHistory, (h) => h.appointmentId);
    const byCust = groupBy(ds.appointments.filter((a) => a.customerId), (a) => a.customerId);
    for (const a of ds.appointments) {
      const policy = pol.get(a.policyVersion);
      assert.ok(policy, `${a.id} policy version`);
      assert.ok(a.depositCents <= halfUp(a.totalCents * policy.depositMaxPercent, 100), `${a.id} deposit above ${policy.depositMaxPercent}%`);
      const f = fees.get(a.id);
      if (a.status === 'cancelled') {
        const at = hist.get(a.id).find((h) => h.status === 'cancelled').at;
        assert.ok(at === a.cancelledAt && at <= a.startMs && at >= a.bookedAt);
        const early = at <= a.startMs - policy.freeCancelHours * H;
        if (early) { assert.ok(!f || f.outcome === 'free', `${a.id} early cancel has no fee`); assert.ok(a.depositStatus === 'none' || a.depositStatus === 'refunded', `${a.id} deposit refunded`); }
        else assert.ok(f && f.kind === 'late_cancel' && f.outcome !== 'free', `${a.id} late cancel has a fee row`);
      } else if (a.status === 'no_show') assert.ok(f && f.kind === 'no_show', `${a.id} no-show has a fee row`);
      else assert.ok(!f, `${a.id} (${a.status}) has no fee`);
      if (!f) continue;
      const cap = policy.feeKind === 'percent' ? halfUp(a.totalCents * policy.feeValue, 10000) : policy.feeValue;
      assert.ok(f.amountCents >= 0 && f.amountCents <= Math.min(cap, a.totalCents), `${f.id} fee ${f.amountCents} above cap ${cap}`);
      assert.ok(f.depositKeptCents <= f.amountCents && f.depositKeptCents <= a.depositCents, `${f.id} deposit kept`);
      assert.strictEqual(f.policyVersion, a.policyVersion);
      if (f.outcome === 'fee') {
        assert.ok(f.noticeSentAt && f.noticeSentAt <= f.decidedAt && f.amountCents > 0, `${f.id} needs a prior notice`);
        assert.ok(f.disputeUntil > f.decidedAt);
      } else assert.strictEqual(f.amountCents, 0);
      if (a.status === 'no_show') {
        const prior = (byCust.get(a.customerId) || []).filter((o) => o.status === 'no_show' && o.startMs < a.startMs && o.startMs >= a.startMs - policy.repeatNoShowDays * DAY).length;
        if (prior === 0) assert.strictEqual(f.outcome, 'waived', `${f.id} first no-show of a clean client is waived`);
      }
    }
    for (const a of ds.appointments) {
      if (!a.customerId || a.origin === 'walk_in' || a.totalCents === 0) continue;
      const policy = pol.get(a.policyVersion);
      const prior = (byCust.get(a.customerId) || []).filter((o) => o.status === 'no_show' && o.startMs < a.bookedAt && o.startMs >= a.bookedAt - policy.repeatNoShowDays * DAY).length;
      if (prior >= policy.repeatNoShowCount && m.isActive(a.status)) assert.ok(a.depositCents > 0, `${a.id} repeat no-show client must leave a deposit`);
    }
  });
});

// ---- 11 club
test('inv 11: club transitions, dunning timeline, quota never negative, nothing consumed while not active', () => {
  each((ds) => {
    const usage = groupBy(ds.clubUsage, (u) => `${u.membershipId}|${u.period}|${u.serviceId}`);
    for (const cm of ds.clubMemberships) {
      const h = cm.history;
      assert.strictEqual(h[0].status, 'active');
      for (let i = 1; i < h.length; i++) { assert.ok(m.canClubTransition(h[i - 1].status, h[i].status), `${cm.id} ${h[i - 1].status} -> ${h[i].status}`); assert.ok(h[i].at >= h[i - 1].at); }
      assert.strictEqual(h[h.length - 1].status, cm.status);
      assert.strictEqual(cm.priceCentsSnapshot, ds.clubPlans.find((p) => p.id === cm.planId).priceCents);
      const pd = h.find((x) => x.status === 'past_due');
      const su = h.find((x) => x.status === 'suspended');
      const cl = h.find((x) => x.status === 'closed' && h[h.indexOf(x) - 1].status === 'suspended');
      if (su) assert.strictEqual(su.at - h[h.indexOf(su) - 1].at, m.DUNNING.suspendDays * DAY, `${cm.id} suspended after 10 days`);
      if (cl) assert.strictEqual(cl.at - h[h.indexOf(su)].at, (m.DUNNING.closeDays - m.DUNNING.suspendDays) * DAY, `${cm.id} closed at 30 days`);
      assert.ok(!pd || pd.at <= world.nowMs);
    }
    for (const ch of ds.clubCharges) {
      assert.ok(m.isMoney(ch.amountCents) && ch.attempts.length >= 1);
      if (ch.status === 'failed') for (let i = 1; i < ch.attempts.length; i++) assert.strictEqual(ch.attempts[i].at - ch.attempts[i - 1].at, m.DUNNING.retryDays * DAY, `${ch.id} retries every 3 days`);
      if (ch.status === 'paid' || ch.status === 'recovered') assert.ok(ch.paidAt && ch.attempts[ch.attempts.length - 1].ok);
    }
    for (const [k, list] of usage) {
      const [mid, , sid] = k.split('|');
      const cover = ds.clubPlans.find((p) => p.id === ds.clubMemberships.find((c) => c.id === mid).planId).covers.find((c) => c.serviceId === sid);
      assert.ok(cover.quantity === null || list.length <= cover.quantity, `${k} quota exceeded`);
    }
    for (const u of ds.clubUsage) {
      const cm = ds.clubMemberships.find((c) => c.id === u.membershipId);
      const st = q.clubStatusAt(cm, ds.appointments.find((a) => a.id === u.appointmentId).startMs);
      assert.ok(st === 'active' || st === 'cancel_at_period_end', `${u.id} consumed while ${st}`);
    }
  });
});

// ---- 12 past due and MRR
test('inv 12: past due definition, MRR is the sum of active price snapshots, churn is in basis points', () => {
  let anyPastDue = false;
  each((ds) => {
    const sub = ds.subscriptions[0];
    const failed = ds.subscriptionInvoices.filter((i) => i.status === 'failed').sort((a, b) => a.dueAt - b.dueAt);
    if (sub.status === 'past_due') {
      anyPastDue = true;
      assert.ok(failed.length >= 1);
      assert.strictEqual(sub.pastDueSince, failed[0].attempts[0].at);
      assert.ok(world.nowMs - sub.pastDueSince < m.SUBSCRIPTION_DUNNING.suspendDays * DAY);
    } else { assert.strictEqual(sub.pastDueSince, null); assert.strictEqual(failed.length, 0); }
    for (const i of ds.subscriptionInvoices) { assert.ok(['paid', 'failed', 'open'].includes(i.status)); if (i.status === 'paid') assert.ok(i.paidAt >= i.dueAt); }
    const want = sum(ds.clubMemberships.filter((c) => c.status === 'active'), (c) => c.priceCentsSnapshot);
    const got = q.mrr(ds, world.nowMs);
    assert.strictEqual(got.mrrCents, want);
    assert.strictEqual(got.atRiskCents, sum(ds.clubMemberships.filter((c) => c.status === 'past_due'), (c) => c.priceCentsSnapshot));
    const c = q.churn(ds, ds.meta.nowDay.slice(0, 7));
    assert.strictEqual(c.churnBps, c.liveAtStart ? halfUp(c.left * 10000, c.liveAtStart) : 0);
    const seats = ds.memberships.filter((x) => x.roles.includes('barber')).length;
    assert.strictEqual(sub.extraSeats, Math.max(0, seats - m.PLANS[sub.plan].barbers));
  });
  assert.ok(anyPastDue, 'at least one tenant is past due');
});

// ---- 13 stock
test('inv 13: stock never negative, weighted average replayed exactly, count adjustments carry a reason', () => {
  each((ds) => {
    const mov = groupBy(ds.stockMovements, (x) => x.productId);
    for (const p of ds.products) {
      let stock = 0; let avg = 0;
      const list = (mov.get(p.id) || []).sort((a, b) => a.at - b.at || a.seq - b.seq);
      for (const x of list) {
        if (x.kind === 'entry') { avg = stock + x.qty > 0 ? halfUp(stock * avg + x.qty * x.unitCostCents, stock + x.qty) : x.unitCostCents; }
        stock += x.qty;
        assert.ok(stock >= 0, `${p.id} negative`);
        assert.strictEqual(x.stockAfter, stock, `${x.id} stockAfter`);
        assert.strictEqual(x.avgCostAfterCents, avg, `${x.id} average cost`);
        if (x.kind === 'count_adjust') assert.ok(x.reason && x.qty !== 0);
        assert.ok((x.kind === 'entry') === (x.qty > 0 && x.kind === 'entry'));
        if (x.kind === 'sale' || x.kind === 'internal_use' || x.kind === 'loss' || x.kind === 'breakage') assert.ok(x.qty < 0);
      }
      assert.strictEqual(p.stock, stock);
      assert.strictEqual(p.costCents, avg);
    }
    assert.deepStrictEqual(q.lowStock(ds).map((p) => p.id), ds.products.filter((p) => p.stock <= p.minStock).map((p) => p.id));
    const lines = groupBy(ds.saleLines, (l) => l.saleId);
    for (const s of ds.sales) assert.strictEqual(sum(lines.get(s.id), (l) => l.qty * l.unitCentsSnapshot), s.totalCents);
    for (const l of ds.saleLines) assert.ok(ds.stockMovements.some((x) => x.kind === 'sale' && x.refId === l.id && x.qty === -l.qty), `${l.id} has its stock movement`);
  });
});

// ---- 14 waitlist
test('inv 14: waitlist offers respect windows, order, one open offer per slot, and booked clients leave other queues', () => {
  let offers = 0;
  let accepted = 0;
  each((ds) => {
    const entries = new Map(ds.waitlistEntries.map((e) => [e.id, e]));
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    const pol = ds.cancellationPolicies[ds.cancellationPolicies.length - 1];
    const bySlot = groupBy(ds.waitlistOffers, (o) => o.sourceAppointmentId);
    for (const [src, list] of bySlot) {
      list.sort((a, b) => a.offeredAt - b.offeredAt);
      assert.strictEqual(apt.get(src).status, 'cancelled', 'only cancelled bookings free a slot');
      assert.ok(list.filter((o) => o.result === 'open').length <= 1);
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        offers += 1;
        const e = entries.get(o.entryId);
        const day = ymd(ds.shops[0].tz, o.startMs);
        assert.ok(day >= e.fromDay && day <= e.toDay, `${o.id} outside the entry range`);
        assert.ok(e.membershipId === null || e.membershipId === o.membershipId);
        assert.ok(sum(e.serviceIds, (id) => ds.services.find((s) => s.id === id).durationMin) * 60000 <= o.endMs - o.startMs, `${o.id} service does not fit the slot`);
        assert.strictEqual(o.slotOrigin, 'cancellation');
        assert.strictEqual(o.windowMin, o.startMs - o.offeredAt < 24 * H ? pol.shortNoticeWindowMin : pol.offerWindowMin);
        assert.strictEqual(o.expiresAt - o.offeredAt, o.windowMin * 60000);
        assert.ok(e.createdAt <= o.offeredAt);
        if (o.result === 'accepted') { accepted += 1; assert.ok(o.respondedAt <= o.expiresAt && e.status === 'booked' && e.appointmentId); }
        if (o.result === 'expired') assert.ok(o.respondedAt === null);
        if (i > 0) {
          const prev = list[i - 1];
          assert.ok(prev.result !== 'open' && prev.result !== 'accepted', 'an offer after an accepted or open one');
          assert.ok(o.offeredAt >= (prev.result === 'expired' ? prev.expiresAt : prev.respondedAt), `${o.id} offered before the previous one ended`);
          assert.ok(entries.get(prev.entryId).createdAt <= e.createdAt, `${o.id} skipped the first in line`);
          assert.notStrictEqual(prev.entryId, o.entryId);
        }
      }
    }
    for (const e of ds.waitlistEntries) {
      assert.ok(m.WAITLIST_STATUSES.includes(e.status));
      if (e.status === 'booked') {
        const a = apt.get(e.appointmentId);
        assert.strictEqual(a.origin, 'waitlist');
        for (const other of ds.waitlistEntries) if (other !== e && other.customerId === e.customerId && other.createdAt < a.bookedAt) assert.ok(other.status !== 'waiting' && other.status !== 'offered', `${other.id} still queued after ${e.id} booked`);
      }
    }
  });
  assert.ok(offers > 0 && accepted > 0, `offers ${offers}, accepted ${accepted}`);
});

// ---- 15 recurrence
test('inv 15: recurrence stays in its horizon, keeps local time, handles holidays with exceptions, one live series per key', () => {
  let holidayExceptions = 0;
  each((ds) => {
    const tz = ds.shops[0].tz;
    const apt = groupBy(ds.appointments.filter((a) => a.seriesId), (a) => a.seriesId);
    const hol = new Set(ds.holidays.map((h) => h.dayKey));
    const keys = new Set();
    for (const s of ds.series) {
      assert.ok(m.FREQUENCIES.includes(s.frequency) && m.SERIES_STATES.includes(s.state));
      if (s.state === 'active' || s.state === 'in_conflict') { const k = `${s.customerId}|${s.membershipId}|${s.weekday}|${s.localStartMin}`; assert.ok(!keys.has(k), `${k} twice`); keys.add(k); }
      const list = apt.get(s.id) || [];
      const future = list.filter((a) => a.startMs >= world.nowMs);
      assert.ok(future.length <= 8, `${s.id} has ${future.length} future occurrences`);
      for (const a of future) assert.ok(a.startMs <= world.nowMs + 90 * DAY, `${s.id} past the 90 day horizon`);
      for (const a of list) { assert.strictEqual(hm(tz, a.startMs), s.localStartMin, `${a.id} local start`); assert.strictEqual(new Date(`${a.dayKey}T12:00:00Z`).getUTCDay(), s.weekday); assert.ok(!hol.has(a.dayKey)); assert.strictEqual(a.origin, 'recurrence'); }
    }
    for (const e of ds.exceptions) {
      assert.ok(m.EXCEPTION_KINDS.includes(e.kind));
      if (e.kind === 'proposed') assert.ok(e.proposalExpiresAt > 0, `${e.id} needs proposalExpiresAt`);
      if (hol.has(e.dayKey)) holidayExceptions += 1;
    }
    for (const a of ds.appointments) if (a.status === 'proposed') assert.ok(a.seriesId, 'only recurrence proposes');
  });
  assert.ok(holidayExceptions > 0, 'a holiday conflict exists in the data');
});

// ---- 16 reviews
test('inv 16: reviews only on done visits, ratings 1 to 5, 24 hour edit window, public name is first name plus month', () => {
  const dist = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
  let done = 0; let reviews = 0;
  each((ds) => {
    const apt = new Map(ds.appointments.map((a) => [a.id, a]));
    const cus = new Map(ds.customers.map((c) => [c.id, c]));
    const seen = new Set();
    for (const r of ds.reviews) {
      const a = apt.get(r.appointmentId);
      assert.strictEqual(a.status, 'done');
      assert.ok(!seen.has(a.id)); seen.add(a.id);
      assert.ok(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5);
      assert.strictEqual(r.editableUntil - r.createdAt, 24 * H);
      assert.ok(r.createdAt >= a.finishedAt && r.createdAt <= world.nowMs);
      const month = m.MONTHS[Number(ymd(ds.shops[0].tz, r.createdAt).slice(5, 7)) - 1];
      assert.strictEqual(r.publicName, `${cus.get(r.customerId).firstName} (${month})`);
      assert.ok(r.rating > 2 || r.privateNote === null || typeof r.privateNote === 'string');
      if (r.rating > 2) assert.strictEqual(r.privateNote, null);
      dist[r.rating] += 1; reviews += 1;
    }
    done += ds.appointments.filter((a) => a.status === 'done').length;
  });
  const share = reviews / done;
  assert.ok(share > 0.3 && share < 0.45, `review share ${share}`);
  assert.ok(dist[5] / reviews > 0.5 && dist[5] / reviews < 0.66, `5 star share ${dist[5] / reviews}`);
});

// ---- 17 segments, time zones
test('inv 15b: segments partition as documented', () => {
  each((ds) => {
    const s = q.segments(ds, world.nowMs);
    const lost = new Set(s.lost);
    for (const id of s.at_risk) assert.ok(!lost.has(id), 'at_risk and lost are exclusive');
    const pol = ds.segmentPolicies[0];
    const visits = groupBy(ds.appointments.filter((a) => a.status === 'done' && a.customerId && a.startMs <= world.nowMs), (a) => a.customerId);
    for (const id of s.loyal) { assert.ok(visits.get(id).length >= pol.loyalMinVisits && !lost.has(id) && !s.at_risk.includes(id)); }
    for (const id of s.lost) { const v = visits.get(id).map((a) => a.startMs).sort((a, b) => a - b); const avg = (v[v.length - 1] - v[0]) / (v.length - 1); assert.ok((world.nowMs - v[v.length - 1]) * 100 > pol.lostFactorX100 * avg); }
    for (const id of s.new) assert.ok(world.nowMs - ds.customers.find((c) => c.id === id).createdAt <= pol.newDays * DAY);
    assert.ok(s.high_value.length >= 1);
    assert.strictEqual(new Set([...s.new, ...s.loyal, ...s.at_risk, ...s.lost]).size > 10, true);
  });
});

test('campaigns: consent-only audiences and at most one message per 7 days per customer', () => {
  each((ds) => {
    const cus = new Map(ds.customers.map((c) => [c.id, c]));
    const sent = new Map();
    for (const cg of [...ds.campaigns].sort((a, b) => a.sentAt - b.sentAt)) {
      for (const id of cg.recipientIds) {
        assert.strictEqual(cus.get(id).consent.marketing, true, `${id} did not consent`);
        assert.ok(!sent.has(id) || cg.sentAt - sent.get(id) >= 7 * DAY, `${id} messaged twice inside 7 days`);
        sent.set(id, cg.sentAt);
      }
    }
  });
});

test('inv 17: local day buckets follow the tenant zone, with a DST change inside the window', () => {
  each((ds) => {
    const tz = ds.shops[0].tz;
    for (const a of ds.appointments) assert.strictEqual(a.dayKey, ymd(tz, a.startMs));
    const first = m.zonedToUtc(tz, ds.meta.fromDay, 12 * 60);
    const offsets = new Set();
    for (let t = first; t < m.zonedToUtc(tz, ds.meta.toDay, 12 * 60); t += 7 * DAY) offsets.add(m.offsetMinutes(tz, t));
    assert.ok(offsets.size >= 2, `${tz} changes offset inside the window`);
    for (const a of ds.appointments.slice(0, 3000)) assert.strictEqual(m.localParts(tz, a.startMs).minuteOfDay, hm(tz, a.startMs));
  });
  const ny = world.tenants['old-mill'];
  const day = (k) => ny.appointments.filter((a) => a.dayKey === k).length;
  // 2026-03-08 is the New York spring-forward Sunday: the shop is closed, but the days around it are busy and keep their local 9:00 start.
  assert.ok(ny.meta.fromDay < '2026-03-08' && ny.meta.toDay > '2026-03-08');
  assert.strictEqual(day('2026-03-08'), 0, 'closed on the DST Sunday');
  assert.ok(day('2026-03-07') > 0 && day('2026-03-10') > 0, 'busy on both sides of the change');
});

test('inv 19: every string and key of every tenant is ASCII', () => {
  for (const ds of tenants) {
    const text = JSON.stringify(ds);
    const bad = text.match(/[^\x00-\x7f]/g);
    assert.strictEqual(bad, null, `non-ASCII: ${bad && bad.slice(0, 5).join(',')}`);
  }
});

test('the dataset stays inside its size and now-anchor contract', () => {
  for (const ds of tenants) {
    assert.strictEqual(ds.meta.nowMs, world.nowMs);
    for (const a of ds.appointments) { assert.ok(a.bookedAt <= world.nowMs, `${a.id} booked in the future`); }
    for (const a of ds.appointments) if (a.status === 'done') assert.ok(a.finishedAt <= world.nowMs);
  }
});
