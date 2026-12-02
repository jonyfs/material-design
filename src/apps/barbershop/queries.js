/*
 * Barber Suite read functions. Pure: every function takes one tenant dataset (see generate.js) and returns plain data.
 * Indexes are memoised per dataset object in WeakMaps, so build a dataset fully before the first read of appointments.
 * Static tables (hours, work slots, holidays, time off) have their own index, so the generator can use workIntervals
 * while it is still adding appointments. Money is integer minor units; instants are UTC ms; days are local day keys.
 */
const m = require('./model');

const DAY = 86400000;
const MIN = 60000;
const memos = new WeakMap();
const staticMemos = new WeakMap();
const tzOf = (ds) => ds.shops[0].tz;
const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
function push(map, key, v) { const l = map.get(key); if (l) l.push(v); else map.set(key, [v]); }

// ---------------------------------------------------------------- indexes
function staticIndex(ds) {
  let s = staticMemos.get(ds);
  if (s) return s;
  s = {hours: new Map(), slots: new Map(), holidays: new Map(), timeOff: new Map(), members: new Map(), intervals: new Map(), base: new Map(), tables: new Map(), clubByCustomer: new Map(), step: (ds.bookingPolicies[0] && ds.bookingPolicies[0].slotStepMin) || 15};
  for (const h of ds.businessHours) s.hours.set(h.weekday, h.intervals);
  for (const x of ds.workScheduleSlots) push(s.slots, `${x.membershipId}|${x.weekday}`, x);
  for (const h of ds.holidays) if (h.closed) s.holidays.set(h.dayKey, h);
  for (const t of ds.timeOff) push(s.timeOff, t.membershipId, t);
  for (const x of ds.memberships) s.members.set(x.id, x);
  for (const c of ds.clubMemberships) push(s.clubByCustomer, c.customerId, c);
  staticMemos.set(ds, s);
  return s;
}

function index(ds) {
  let ix = memos.get(ds);
  if (ix) return ix;
  const sorted = [...ds.appointments].sort((a, b) => a.startMs - b.startMs || (a.id < b.id ? -1 : 1));
  ix = {byId: new Map(), byMemberDay: new Map(), byResourceDay: new Map(), byDay: new Map(), byCustomer: new Map(), payByAppt: new Map(), refundsByPay: new Map(), itemsByAppt: new Map(), appointments: sorted};
  for (const a of sorted) {
    ix.byId.set(a.id, a);
    push(ix.byMemberDay, `${a.membershipId}|${a.dayKey}`, a);
    push(ix.byResourceDay, `${a.chairId}|${a.dayKey}`, a);
    if (a.basinId) push(ix.byResourceDay, `${a.basinId}|${a.dayKey}`, a);
    push(ix.byDay, a.dayKey, a);
    if (a.customerId) push(ix.byCustomer, a.customerId, a);
  }
  for (const p of ds.payments) if (p.appointmentId) ix.payByAppt.set(p.appointmentId, p);
  for (const r of ds.refunds) push(ix.refundsByPay, r.paymentId, r);
  for (const i of ds.appointmentItems) push(ix.itemsByAppt, i.appointmentId, i);
  memos.set(ds, ix);
  return ix;
}
/** id -> row for any table of the dataset, memoised on first read: read a table only once it is complete. */
function table(ds, key) {
  const s = staticIndex(ds);
  let t = s.tables.get(key);
  if (!t) { t = new Map(); for (const r of ds[key]) t.set(r.id, r); s.tables.set(key, t); }
  return t;
}

// ---------------------------------------------------------------- hours
function subtract(intervals, cuts) {
  let out = intervals;
  for (const [c0, c1] of cuts) {
    const next = [];
    for (const iv of out) {
      if (!overlaps(iv.startMin, iv.endMin, c0, c1)) { next.push(iv); continue; }
      if (iv.startMin < c0) next.push({startMin: iv.startMin, endMin: c0});
      if (c1 < iv.endMin) next.push({startMin: c1, endMin: iv.endMin});
    }
    out = next;
  }
  return out;
}
const isClosedHoliday = (ds, dayKey) => staticIndex(ds).holidays.has(dayKey);
/** Shop hours intersected with the barber's work slots on that day (lunch is a gap). Holidays give nothing. */
function baseIntervals(ds, membershipId, dayKey) {
  const s = staticIndex(ds);
  const key = `${membershipId}|${dayKey}`;
  let r = s.base.get(key);
  if (r) return r;
  r = [];
  if (!s.holidays.has(dayKey)) {
    const wd = m.weekdayOf(dayKey);
    const shop = s.hours.get(wd) || [];
    for (const x of s.slots.get(`${membershipId}|${wd}`) || []) {
      if ((x.validFrom && dayKey < x.validFrom) || (x.validTo && dayKey > x.validTo)) continue;
      for (const iv of shop) {
        const a = Math.max(iv.startMin, x.startMin);
        const b = Math.min(iv.endMin, x.endMin);
        if (a < b) r.push({startMin: a, endMin: b});
      }
    }
    r.sort((p, q) => p.startMin - q.startMin);
  }
  s.base.set(key, r);
  return r;
}
function timeOffCuts(ds, membershipId, dayKey) {
  const tz = tzOf(ds);
  const s = staticIndex(ds);
  const list = s.timeOff.get(membershipId);
  if (!list) return [];
  const d0 = m.startOfLocalDay(tz, dayKey);
  const d1 = m.endOfLocalDay(tz, dayKey);
  const cuts = [];
  for (const t of list) {
    if (!overlaps(t.startMs, t.endMs, d0, d1)) continue;
    const a = t.startMs <= d0 ? 0 : m.localParts(tz, t.startMs).minuteOfDay;
    const b = t.endMs >= d1 ? 1440 : m.localParts(tz, t.endMs).minuteOfDay;
    cuts.push([a, b]);
  }
  return cuts;
}
/** Minutes of the day the barber can take clients: base intervals minus time off. */
function workIntervals(ds, membershipId, dayKey) {
  const s = staticIndex(ds);
  const key = `${membershipId}|${dayKey}`;
  let r = s.intervals.get(key);
  if (!r) { r = subtract(baseIntervals(ds, membershipId, dayKey), timeOffCuts(ds, membershipId, dayKey)); s.intervals.set(key, r); }
  return r;
}
const isOpenDay = (ds, shopId, dayKey) => !isClosedHoliday(ds, dayKey) && staticIndex(ds).hours.has(m.weekdayOf(dayKey));

// ---------------------------------------------------------------- availability and conflicts
const active = (a) => m.isActive(a.status);
const resourceOrder = (ds, kind, preferred) => {
  const list = ds.chairs.filter((c) => c.kind === kind);
  return preferred ? [...list.filter((c) => c.id === preferred), ...list.filter((c) => c.id !== preferred)] : list;
};
function resourceFree(ix, resourceId, dayKey, s, e, excludeId) {
  for (const a of ix.byResourceDay.get(`${resourceId}|${dayKey}`) || []) if (active(a) && a.id !== excludeId && overlaps(s, e, a.startMs, a.endMs)) return false;
  return true;
}
/**
 * Bookable starts for one barber on one local day. Honours hours, time off, holidays, existing bookings (plus an
 * optional buffer between them), chair and basin contention, slot holds and the minimum lead time.
 * `holds`: [{membershipId, startMs, endMs, expiresAtMs}], a hold blocks only while `expiresAtMs > nowMs`.
 */
function availableSlots(ds, o) {
  const tz = tzOf(ds);
  const ix = index(ds);
  const step = staticIndex(ds).step;
  const buf = o.bufferMin || 0;
  const mem = staticIndex(ds).members.get(o.membershipId);
  const mine = (ix.byMemberDay.get(`${o.membershipId}|${o.dayKey}`) || []).filter((a) => active(a) && a.id !== o.excludeId);
  const holds = (o.holds || []).filter((h) => h.membershipId === o.membershipId && (o.nowMs === undefined || h.expiresAtMs > o.nowMs));
  const earliest = o.nowMs === undefined ? -Infinity : o.nowMs + (o.minLeadMin || 0) * MIN;
  const chairs = resourceOrder(ds, 'chair', mem && mem.chairId);
  const basins = o.needsBasin ? resourceOrder(ds, 'basin') : [];
  const out = [];
  for (const iv of workIntervals(ds, o.membershipId, o.dayKey)) {
    for (let t = Math.ceil(iv.startMin / step) * step; t + o.durationMin <= iv.endMin; t += step) {
      const s = m.zonedToUtc(tz, o.dayKey, t);
      const e = s + o.durationMin * MIN;
      if (s < earliest) continue;
      const eb = e + buf * MIN;
      if (mine.some((a) => overlaps(s, eb, a.startMs, a.endMs + buf * MIN))) continue;
      if (holds.some((h) => overlaps(s, e, h.startMs, h.endMs))) continue;
      const chair = chairs.find((c) => resourceFree(ix, c.id, o.dayKey, s, e, o.excludeId));
      if (!chair) continue;
      let basin = null;
      if (o.needsBasin) { basin = basins.find((c) => resourceFree(ix, c.id, o.dayKey, s, e, o.excludeId)); if (!basin) continue; }
      out.push({dayKey: o.dayKey, startMin: t, startMs: s, endMs: e, membershipId: o.membershipId, chairId: chair.id, basinId: basin ? basin.id : null});
    }
  }
  return out;
}
/** Every reason a candidate booking cannot stand: holiday, hours, time_off, barber, chair, basin. */
function findConflicts(ds, c) {
  const tz = tzOf(ds);
  const ix = index(ds);
  const out = [];
  const dayKey = m.localDayKey(tz, c.startMs);
  if (isClosedHoliday(ds, dayKey)) out.push({kind: 'holiday', id: staticIndex(ds).holidays.get(dayKey).id});
  else {
    const s0 = m.localParts(tz, c.startMs).minuteOfDay;
    const s1 = s0 + Math.round((c.endMs - c.startMs) / MIN);
    if (!baseIntervals(ds, c.membershipId, dayKey).some((iv) => s0 >= iv.startMin && s1 <= iv.endMin)) out.push({kind: 'hours', id: null});
  }
  for (const t of staticIndex(ds).timeOff.get(c.membershipId) || []) if (overlaps(c.startMs, c.endMs, t.startMs, t.endMs)) out.push({kind: 'time_off', id: t.id});
  const clash = (list) => list.find((a) => active(a) && a.id !== c.excludeId && overlaps(c.startMs, c.endMs, a.startMs, a.endMs));
  const b = clash(ix.byMemberDay.get(`${c.membershipId}|${dayKey}`) || []);
  if (b) out.push({kind: 'barber', id: b.id});
  if (c.chairId) { const x = clash(ix.byResourceDay.get(`${c.chairId}|${dayKey}`) || []); if (x) out.push({kind: 'chair', id: x.id}); }
  if (c.basinId) { const x = clash(ix.byResourceDay.get(`${c.basinId}|${dayKey}`) || []); if (x) out.push({kind: 'basin', id: x.id}); }
  return out;
}
const hasConflict = (ds, c) => findConflicts(ds, c).length > 0;

// ---------------------------------------------------------------- cancellation, deposit, no-shows
const HOUR = 3600000;
/**
 * The cancellation rule. Free up to `freeCancelHours` before the start (deadline inclusive). Later, or on a no-show,
 * the fee is fixed or a percent (basis points) of the price, never above the price; the deposit pays the fee first and
 * the rest is refunded. The first no-show of a clean client is waived, and no fee exists without a prior notice.
 */
function cancellationFee(o) {
  const {policy, totalCents, depositCents, startMs, kind, cancelledAtMs, priorNoShows, noticeSent} = o;
  const refundAll = (outcome, reason) => ({outcome, feeCents: 0, depositKeptCents: 0, depositRefundCents: depositCents, reason});
  if (kind === 'cancel' && cancelledAtMs <= startMs - policy.freeCancelHours * HOUR) return refundAll('free', 'within_free_window');
  if (kind === 'no_show' && priorNoShows === 0) return refundAll('waived', 'first_no_show');
  if (!noticeSent) return refundAll('waived', 'no_notice');
  const raw = policy.feeKind === 'percent' ? m.pct(totalCents, policy.feeValue) : policy.feeValue;
  const feeCents = Math.min(raw, totalCents);
  if (feeCents === 0) return refundAll('waived', 'nothing_to_charge');
  const depositKeptCents = Math.min(depositCents, feeCents);
  return {outcome: 'fee', feeCents, depositKeptCents, depositRefundCents: depositCents - depositKeptCents, reason: kind === 'no_show' ? 'no_show' : 'late_cancellation'};
}
/** Deposit asked at booking, capped at `depositMaxPercent` of the price. */
function depositFor(policy, {totalCents, requestedCents}) { return Math.min(requestedCents, m.pct(totalCents, policy.depositMaxPercent * 100)); }
function priorNoShows(ds, customerId, asOfMs, days) {
  return (index(ds).byCustomer.get(customerId) || []).filter((a) => a.status === 'no_show' && a.startMs < asOfMs && a.startMs >= asOfMs - days * DAY).length;
}
const needsDeposit = (ds, customerId, asOfMs, policy) => priorNoShows(ds, customerId, asOfMs, policy.repeatNoShowDays) >= policy.repeatNoShowCount;

// ---------------------------------------------------------------- price chain
function validatePriceRule(r) {
  const errs = [];
  if (!r.validTo) errs.push('end_date_required');
  else if (r.validFrom && r.validTo < r.validFrom) errs.push('ends_before_start');
  if (!Number.isSafeInteger(r.value)) errs.push('value_not_integer');
  return errs;
}
const dayValid = (r, dayKey) => (!r.validFrom || dayKey >= r.validFrom) && (!r.validTo || dayKey <= r.validTo);
const applyRule = (base, r) => {
  const delta = r.valueKind === 'percent' ? m.pct(base, r.value) : r.value;
  return Math.max(0, r.kind === 'discount' ? base - delta : base + delta);
};
/**
 * One price per item, first match wins: club -> package balance -> client agreement -> price rule -> per-barber -> list.
 * Rules and agreements work on the per-barber price when there is one. `club` is {membershipId, left} from clubCoverage.
 */
function resolvePrice(ds, {serviceId, membershipId, customerId, startMs, club}) {
  const tz = tzOf(ds);
  const service = table(ds, 'services').get(serviceId);
  const listCents = service.priceCents;
  const done = (priceCents, source, reason, ruleId = null) => ({priceCents, listCents, source, ruleId, reason});
  if (club && club.left > 0) return done(0, 'club', 'club');
  const parts = m.localParts(tz, startMs);
  if (customerId) {
    let best = null;
    for (const b of ds.bundleBalances) {
      if (b.customerId !== customerId || b.remaining <= 0 || b.expiresAt <= startMs || b.purchasedAt > startMs) continue;
      const bundle = table(ds, 'bundles').get(b.bundleId);
      if (bundle.serviceId === serviceId && (!best || b.expiresAt < best.b.expiresAt)) best = {b, bundle};
    }
    if (best) return done(0, 'bundle', best.bundle.name);
  }
  let base = listCents;
  let baseSource = 'list';
  const own = ds.servicePrices.find((p) => p.serviceId === serviceId && p.membershipId === membershipId && dayValid(p, parts.dayKey));
  if (own) { base = own.priceCents; baseSource = 'barber'; }
  if (customerId) {
    const ags = ds.priceAgreements.filter((a) => a.customerId === customerId && (a.serviceId === serviceId || a.serviceId === null));
    ags.sort((a, b) => (b.serviceId === null ? 0 : 1) - (a.serviceId === null ? 0 : 1));
    if (ags[0]) return done(ags[0].kind === 'percent' ? base - m.pct(base, ags[0].value) : ags[0].value, 'agreement', ags[0].reason);
  }
  let rule = null;
  for (const r of ds.priceRules) {
    if (validatePriceRule(r).length || !dayValid(r, parts.dayKey)) continue;
    if (r.weekdays.length && !r.weekdays.includes(parts.weekday)) continue;
    if (parts.minuteOfDay < r.fromMin || parts.minuteOfDay >= r.toMin) continue;
    if (r.serviceIds.length && !r.serviceIds.includes(serviceId)) continue;
    if (!rule || r.priority > rule.priority || (r.priority === rule.priority && r.validFrom > rule.validFrom)) rule = r;
  }
  if (rule) return done(applyRule(base, rule), 'rule', rule.name, rule.id);
  return baseSource === 'barber' ? done(base, 'barber', 'barber_price') : done(base, 'list', 'list');
}

// ---------------------------------------------------------------- club
function clubStatusAt(cm, ms) {
  let s = null;
  for (const h of cm.history) if (h.at <= ms) s = h.status; else break;
  return s;
}
const monthKey = (tz, ms) => m.localDayKey(tz, ms).slice(0, 7);
/** The club membership of a customer that covers a service at an instant, with its remaining monthly quota. */
function clubCoverage(ds, customerId, serviceId, startMs, extraUsed = 0) {
  const tz = tzOf(ds);
  const period = monthKey(tz, startMs);
  const weekday = m.localParts(tz, startMs).weekday;
  for (const cm of staticIndex(ds).clubByCustomer.get(customerId) || []) {
    const st = clubStatusAt(cm, startMs);
    if (st !== 'active' && st !== 'cancel_at_period_end') continue;
    const plan = table(ds, 'clubPlans').get(cm.planId);
    const cover = plan.covers.find((c) => c.serviceId === serviceId);
    if (!plan.active || !cover || (plan.days && !plan.days.includes(weekday))) continue;
    if (cover.quantity === null) return {membershipId: cm.id, left: Number.MAX_SAFE_INTEGER};
    const used = ds.clubUsage.filter((u) => u.membershipId === cm.id && u.period === period && u.serviceId === serviceId).length + extraUsed;
    if (cover.quantity - used > 0) return {membershipId: cm.id, left: cover.quantity - used};
  }
  return null;
}
/** Monthly recurring revenue: price snapshots of active memberships; past due ones are reported as at risk. */
function mrr(ds, asOfMs) {
  const r = {mrrCents: 0, atRiskCents: 0, activeCount: 0, pastDueCount: 0};
  for (const cm of ds.clubMemberships) {
    const st = clubStatusAt(cm, asOfMs);
    if (st === 'active') { r.mrrCents += cm.priceCentsSnapshot; r.activeCount += 1; }
    else if (st === 'past_due') { r.atRiskCents += cm.priceCentsSnapshot; r.pastDueCount += 1; }
  }
  return r;
}
/** Memberships live at the start of a month (not closed or withdrawn) that closed or withdrew during it, in basis points. */
function churn(ds, month, tz = tzOf(ds)) {
  const [y, mo] = month.split('-').map(Number);
  const start = m.startOfLocalDay(tz, `${month}-01`);
  const end = m.startOfLocalDay(tz, `${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, '0')}-01`);
  let liveAtStart = 0;
  let left = 0;
  for (const cm of ds.clubMemberships) {
    const st = clubStatusAt(cm, start);
    if (st === null || st === 'closed' || st === 'withdrawn') continue;
    liveAtStart += 1;
    if (cm.history.some((h) => (h.status === 'closed' || h.status === 'withdrawn') && h.at >= start && h.at < end)) left += 1;
  }
  return {liveAtStart, left, churnBps: liveAtStart ? m.roundDiv(left * 10000, liveAtStart) : 0};
}
/** Where a failed club charge stands `daysPastDue` days after the first failure. */
const dunningState = (days) => (days >= m.DUNNING.closeDays ? 'closed' : days >= m.DUNNING.suspendDays ? 'suspended' : 'past_due');
function retryDays(maxDays) { const out = []; for (let d = m.DUNNING.retryDays; d < Math.min(maxDays, m.DUNNING.suspendDays); d += m.DUNNING.retryDays) out.push(d); return out; }
function pastDue(ds, asOfMs) {
  const sub = ds.subscriptions[0];
  let subscription = {status: 'active', days: 0, step: null, openCents: 0};
  if (sub) {
    const days = sub.pastDueSince ? Math.floor((asOfMs - sub.pastDueSince) / DAY) : 0;
    const openCents = ds.subscriptionInvoices.filter((i) => i.status === 'failed').reduce((a, i) => a + i.amountCents, 0);
    const late = sub.status === 'past_due' || sub.status === 'suspended';
    subscription = {status: sub.status, days: late ? days : 0, step: late ? (days >= m.SUBSCRIPTION_DUNNING.suspendDays ? 'suspended' : 'past_due') : null, openCents: late ? openCents : 0};
  }
  let clubMembers = 0;
  let clubSuspended = 0;
  for (const cm of ds.clubMemberships) { const st = clubStatusAt(cm, asOfMs); if (st === 'past_due') clubMembers += 1; else if (st === 'suspended') clubSuspended += 1; }
  return {subscription, clubMembers, clubSuspended};
}

// ---------------------------------------------------------------- KPIs
const paidOf = (ix, a) => { const p = ix.payByAppt.get(a.id); return p ? p : null; };
const refundedOf = (ix, p) => (ix.refundsByPay.get(p.id) || []).reduce((s, r) => s + r.cents, 0);
function kpis(ds, {fromDay, toDay, membershipId}) {
  const ix = index(ds);
  const byStatus = Object.fromEntries(m.STATUSES.map((s) => [s, 0]));
  let revenueCents = 0; let tipsCents = 0; let feeRevenueCents = 0; let bookedMinutes = 0; let availableMinutes = 0;
  const staff = membershipId ? [membershipId] : ds.memberships.filter((x) => x.roles.includes('barber')).map((x) => x.id);
  for (const dayKey of m.dayRange(fromDay, toDay)) {
    for (const id of staff) for (const iv of workIntervals(ds, id, dayKey)) availableMinutes += iv.endMin - iv.startMin;
    for (const a of ix.byDay.get(dayKey) || []) {
      if (membershipId && a.membershipId !== membershipId) continue;
      byStatus[a.status] += 1;
      if (active(a)) bookedMinutes += Math.round((a.endMs - a.startMs) / MIN);
      const p = a.status === 'done' ? paidOf(ix, a) : null;
      if (p) { revenueCents += p.billCents - refundedOf(ix, p); tipsCents += p.tipCents; }
    }
  }
  const apptIds = new Set();
  for (const dayKey of m.dayRange(fromDay, toDay)) for (const a of ix.byDay.get(dayKey) || []) if (!membershipId || a.membershipId === membershipId) apptIds.add(a.id);
  for (const f of ds.appointmentFees) if (f.outcome === 'fee' && apptIds.has(f.appointmentId)) feeRevenueCents += f.amountCents;
  const seen = byStatus.done + byStatus.no_show;
  return {
    revenueCents, tipsCents, feeRevenueCents, byStatus, bookedMinutes, availableMinutes,
    noShowRateBps: seen ? m.roundDiv(byStatus.no_show * 10000, seen) : 0,
    utilisationBps: availableMinutes ? m.roundDiv(bookedMinutes * 10000, availableMinutes) : 0,
    avgTicketCents: byStatus.done ? m.roundDiv(revenueCents, byStatus.done) : 0,
  };
}

// ---------------------------------------------------------------- CRM
const SEGMENT_ALIASES = {lapsed: 'lost', vip: 'high_value', at_risk: 'at_risk', new: 'new', loyal: 'loyal'};
/** Segments are computed from facts and thresholds, never stored. at_risk and lost are exclusive; the rest may overlap. */
function segments(ds, asOfMs) {
  const ix = index(ds);
  const pol = ds.segmentPolicies[0] || m.DEFAULT_SEGMENT_POLICY;
  const out = Object.fromEntries(m.SEGMENTS.map((s) => [s, []]));
  const spend = [];
  for (const c of ds.customers) {
    const visits = (ix.byCustomer.get(c.id) || []).filter((a) => a.status === 'done' && a.startMs <= asOfMs);
    if (c.createdAt !== undefined && c.createdAt <= asOfMs && asOfMs - c.createdAt <= pol.newDays * DAY) out.new.push(c.id);
    if (!visits.length) continue;
    spend.push([c.id, visits.reduce((s, a) => s + a.totalCents, 0)]);
    const first = visits[0].startMs;
    const last = visits[visits.length - 1].startMs;
    let state = null;
    if (visits.length >= 2) {
      const avg = (last - first) / (visits.length - 1);
      const since = asOfMs - last;
      if (avg > 0 && since * 100 > pol.lostFactorX100 * avg) state = 'lost';
      else if (avg > 0 && since * 100 > pol.atRiskFactorX100 * avg) state = 'at_risk';
    }
    if (state) out[state].push(c.id);
    else if (visits.length >= pol.loyalMinVisits) out.loyal.push(c.id);
  }
  const n = Math.max(1, Math.ceil((spend.length * pol.highValuePercent) / 100));
  const top = new Set(spend.filter((s) => s[1] > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map((s) => s[0]));
  out.high_value = ds.customers.filter((c) => top.has(c.id)).map((c) => c.id);
  return out;
}
const segmentOf = (ds, customerId, asOfMs) => { const s = segments(ds, asOfMs); return m.SEGMENTS.filter((k) => s[k].includes(customerId)); };
/** Consent-only audience of a segment, minus anyone messaged in the last 7 days. */
function campaignAudience(ds, {segment, asOfMs}) {
  const recent = new Set();
  for (const c of ds.campaigns) if (c.sentAt <= asOfMs && c.sentAt > asOfMs - 7 * DAY) for (const id of c.recipientIds) recent.add(id);
  const byId = table(ds, 'customers');
  return segments(ds, asOfMs)[segment].filter((id) => byId.get(id).consent && byId.get(id).consent.marketing === true && !recent.has(id));
}
/** Products at or below their minimum stock (internal-use items included). */
const lowStock = (ds) => ds.products.filter((p) => p.stock <= p.minStock);
function findDuplicates(ds) {
  const byPhone = new Map();
  for (const c of ds.customers) if (c.phone) push(byPhone, c.phone, c.id);
  return [...byPhone.values()].filter((l) => l.length > 1);
}
function customerHistory(ds, customerId) {
  const ix = index(ds);
  const visits = [...(ix.byCustomer.get(customerId) || [])].sort((a, b) => b.startMs - a.startMs || (a.id < b.id ? -1 : 1));
  const done = visits.filter((a) => a.status === 'done');
  return {
    visits, doneCount: done.length, noShowCount: visits.filter((a) => a.status === 'no_show').length,
    lifetimeCents: done.reduce((s, a) => s + a.totalCents, 0), lastDoneAt: done.length ? done[0].startMs : null,
  };
}

// ---------------------------------------------------------------- money reconciliation
function reconcilePayouts(ds) {
  const problems = [];
  const linesByPay = new Map();
  const linesByPayout = new Map();
  for (const l of ds.paymentLines) { push(linesByPay, l.paymentId, l); push(linesByPayout, l.payoutId, l); }
  for (const p of ds.payments) {
    const ls = linesByPay.get(p.id) || [];
    if (ls.reduce((s, l) => s + l.amountCents, 0) !== p.amountCents) problems.push(`${p.id}: lines do not add up to the amount`);
    if (ls.reduce((s, l) => s + l.providerFeeCents, 0) !== p.providerFeeCents) problems.push(`${p.id}: line fees do not add up to the provider fee`);
  }
  const r = {grossCents: 0, providerFeeCents: 0, platformFeeCents: 0, netCents: 0};
  const by = new Map();
  for (const po of ds.payouts) {
    const ls = linesByPayout.get(po.id) || [];
    if (ls.reduce((s, l) => s + l.amountCents, 0) !== po.grossCents) problems.push(`${po.id}: gross differs from its lines`);
    if (ls.reduce((s, l) => s + l.providerFeeCents, 0) !== po.providerFeeCents) problems.push(`${po.id}: fees differ from its lines`);
    if (po.netCents !== po.grossCents - po.providerFeeCents - po.platformFeeCents) problems.push(`${po.id}: net is not gross minus fees`);
    if (ls.length !== po.lineCount) problems.push(`${po.id}: line count`);
    r.grossCents += po.grossCents; r.providerFeeCents += po.providerFeeCents; r.platformFeeCents += po.platformFeeCents; r.netCents += po.netCents;
    const k = po.membershipId || '';
    const row = by.get(k) || {membershipId: po.membershipId, grossCents: 0, feeCents: 0, netCents: 0};
    row.grossCents += po.grossCents; row.feeCents += po.providerFeeCents + po.platformFeeCents; row.netCents += po.netCents;
    by.set(k, row);
  }
  const known = new Set(ds.payouts.map((p) => p.id));
  for (const l of ds.paymentLines) if (!known.has(l.payoutId)) problems.push(`${l.id}: no payout`);
  return {ok: problems.length === 0, problems, ...r, byBeneficiary: [...by.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((e) => e[1])};
}
function commissionRate(ds, membershipId, dayKey) {
  let rate = 0; let from = '';
  for (const r of ds.commissionRules) if (r.membershipId === membershipId && (r.validFrom || '') <= dayKey && (r.validFrom || '') >= from) { rate = r.percentBps; from = r.validFrom || ''; }
  return rate;
}
/** ESTIMATE only. The real product has not built commissions: percent of the charged price, tip excluded, refund reverses it. */
function commissionPreview(ds, {fromDay, toDay}) {
  const ix = index(ds);
  const lines = [];
  for (const dayKey of m.dayRange(fromDay, toDay)) {
    for (const a of ix.byDay.get(dayKey) || []) {
      const p = a.status === 'done' ? paidOf(ix, a) : null;
      if (!p) continue;
      const refundedCents = Math.min(refundedOf(ix, p), a.totalCents);
      const rateBps = commissionRate(ds, a.membershipId, dayKey);
      lines.push({appointmentId: a.id, membershipId: a.membershipId, baseCents: a.totalCents, refundedCents, rateBps, commissionCents: m.pct(a.totalCents - refundedCents, rateBps)});
    }
  }
  return {lines, baseCents: lines.reduce((s, l) => s + l.baseCents - l.refundedCents, 0), commissionCents: lines.reduce((s, l) => s + l.commissionCents, 0), estimate: true};
}
function reconcileCommission(ds, periodId) {
  const period = table(ds, 'commissionPeriods').get(periodId);
  const want = new Map(commissionPreview(ds, {fromDay: period.startDay, toDay: period.endDay}).lines.map((l) => [l.appointmentId, l]));
  const have = ds.commissionLines.filter((l) => l.periodId === periodId);
  const problems = [];
  for (const l of have) {
    const w = want.get(l.appointmentId);
    if (!w) { problems.push(`${l.id}: appointment is not a paid visit of the period`); continue; }
    for (const k of ['baseCents', 'refundedCents', 'rateBps', 'commissionCents']) if (l[k] !== w[k]) problems.push(`${l.id}: ${k} is ${l[k]}, expected ${w[k]}`);
    want.delete(l.appointmentId);
  }
  for (const id of want.keys()) problems.push(`${id}: no commission line`);
  if (have.length && new Set(have.map((l) => l.appointmentId)).size !== have.length) problems.push('duplicate lines');
  return {ok: problems.length === 0, problems};
}

// ---------------------------------------------------------------- waitlist
const entryDuration = (ds, e) => e.serviceIds.reduce((s, id) => s + table(ds, 'services').get(id).durationMin, 0);
/**
 * Entries that may be offered a freed slot, first in line first. A slot freed by resolving a schedule conflict is
 * never offered (origin other than "cancellation" gives nothing).
 */
function matchWaitlist(ds, slot) {
  if (slot.origin !== 'cancellation') return [];
  const tz = tzOf(ds);
  const dayKey = m.localDayKey(tz, slot.startMs);
  const length = Math.round((slot.endMs - slot.startMs) / MIN);
  const sourceCustomer = slot.sourceCustomerId !== undefined ? slot.sourceCustomerId : (slot.sourceAppointmentId ? (table(ds, 'appointments').get(slot.sourceAppointmentId) || {}).customerId : null);
  const skip = new Set(slot.skipEntryIds || []);
  return ds.waitlistEntries
    .filter((e) => e.status === 'waiting' && !skip.has(e.id) && e.fromDay <= dayKey && dayKey <= e.toDay
      && (e.membershipId === null || e.membershipId === slot.membershipId) && entryDuration(ds, e) <= length
      && e.customerId !== sourceCustomer && (slot.asOfMs === undefined || e.createdAt <= slot.asOfMs))
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
}
/** An offer is open for 30 minutes, or 10 when the slot starts within 24 hours. */
function buildOffer(ds, slot, entryId, policy) {
  const shortNotice = slot.startMs - slot.asOfMs < 24 * HOUR;
  const windowMin = shortNotice ? policy.shortNoticeWindowMin : policy.offerWindowMin;
  return {entryId, membershipId: slot.membershipId, startMs: slot.startMs, endMs: slot.endMs, sourceAppointmentId: slot.sourceAppointmentId, slotOrigin: slot.origin,
    offeredAt: slot.asOfMs, windowMin, expiresAt: slot.asOfMs + windowMin * MIN, result: 'open', respondedAt: null};
}

// ---------------------------------------------------------------- agendas
const nameOf = (c) => (c ? `${c.firstName} ${c.lastName}` : null);
function dayAgenda(ds, membershipId, dayKey) {
  const ix = index(ds);
  const tz = tzOf(ds);
  const all = (ix.byMemberDay.get(`${membershipId}|${dayKey}`) || []).filter((a) => a.status !== 'cancelled');
  const customers = table(ds, 'customers');
  const entries = all.map((a) => ({...a, items: ix.itemsByAppt.get(a.id) || [], customerName: a.customerId ? nameOf(customers.get(a.customerId)) : a.walkInName}));
  const busy = all.filter(active).map((a) => { const s = m.localParts(tz, a.startMs).minuteOfDay; return [s, s + Math.round((a.endMs - a.startMs) / MIN)]; });
  const gaps = subtract(workIntervals(ds, membershipId, dayKey), busy).filter((g) => g.endMin - g.startMin >= staticIndex(ds).step);
  return {dayKey, membershipId, entries, gaps};
}
/** Monday to Sunday around `dayKey`. */
function weekAgenda(ds, membershipId, dayKey) {
  const monday = m.addDays(dayKey, -((m.weekdayOf(dayKey) + 6) % 7));
  return {membershipId, days: m.dayRange(monday, m.addDays(monday, 6)).map((d) => dayAgenda(ds, membershipId, d))};
}

module.exports = {
  index, staticIndex, table, workIntervals, baseIntervals, isOpenDay, isClosedHoliday, availableSlots, findConflicts, hasConflict,
  cancellationFee, depositFor, priorNoShows, needsDeposit, validatePriceRule, resolvePrice,
  clubStatusAt, clubCoverage, mrr, churn, dunningState, retryDays, pastDue, kpis,
  SEGMENT_ALIASES, segments, segmentOf, campaignAudience, findDuplicates, lowStock, customerHistory,
  reconcilePayouts, commissionRate, commissionPreview, reconcileCommission, matchWaitlist, buildOffer, dayAgenda, weekAgenda, monthKey,
};
