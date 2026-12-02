/*
 * Hand-computed fixtures. Every expected number below was worked out on paper from the small dataset built here,
 * never from the generator. June 2026 in New York is EDT (UTC-4); 2026-06-16 is a Tuesday.
 */
const test = require('node:test');
const assert = require('node:assert');
const m = require('./model');
const q = require('./queries');

const TZ = 'America/New_York';
const at = (day, hhmm) => m.zonedToUtc(TZ, day, Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)));
const H = 3600000;

function blank() {
  const ds = {};
  for (const e of m.ENTITIES) ds[e.key] = [];
  return ds;
}
let seq = 0;
const nid = (p) => `${p}${++seq}`;

/** One shop, Tue-Sat 9-12 and 13-18, two barbers, two chairs. */
function mini() {
  const ds = blank();
  ds.shops.push({id: 'S', name: 'Fixture Shop', tz: TZ, currency: 'USD', operatingModel: 'team', plan: 'team'});
  for (const wd of [2, 3, 4, 5, 6]) ds.businessHours.push({id: nid('bh'), shopId: 'S', weekday: wd, intervals: [{startMin: 540, endMin: 720}, {startMin: 780, endMin: 1080}]});
  ds.chairs.push({id: 'c1', shopId: 'S', name: 'Chair 1', kind: 'chair'}, {id: 'c2', shopId: 'S', name: 'Chair 2', kind: 'chair'});
  for (const id of ['m1', 'm2']) {
    ds.people.push({id: `p${id}`, firstName: id, lastName: 'Barber'});
    ds.memberships.push({id, shopId: 'S', personId: `p${id}`, roles: ['barber'], employmentKind: 'employee', status: 'active', chairId: id === 'm1' ? 'c1' : 'c2'});
    for (const wd of [2, 3, 4, 5, 6]) for (const [s, e] of [[540, 720], [780, 1080]]) ds.workScheduleSlots.push({id: nid('ws'), membershipId: id, weekday: wd, startMin: s, endMin: e, validFrom: null, validTo: null});
  }
  ds.holidays.push({id: 'h1', shopId: 'S', dayKey: '2026-06-19', name: 'Fixture Day', closed: true});
  ds.timeOff.push({id: 't1', membershipId: 'm1', startMs: at('2026-06-17', '14:00'), endMs: at('2026-06-17', '15:00'), reason: 'course'});
  ds.services.push({id: 'sv30', shopId: 'S', name: 'Cut', category: 'hair', durationMin: 30, priceCents: 4000, active: true, waitMin: 0, needsBasin: false});
  return ds;
}
function appt(ds, id, o) {
  const a = {id, shopId: 'S', customerId: null, walkInName: 'Walk', membershipId: 'm1', chairId: 'c1', basinId: null, status: 'confirmed', origin: 'online', totalCents: 4000, seriesId: null, ...o};
  a.startMs = at(o.day, o.from);
  a.endMs = at(o.day, o.to);
  a.dayKey = o.day;
  ds.appointments.push(a);
  return a;
}
const starts = (slots) => slots.map((s) => s.startMin);
const range = (from, to, step = 15) => { const out = []; for (let v = from; v <= to; v += step) out.push(v); return out; };

test('availability: hours, existing booking and cancelled booking (Tuesday)', () => {
  const ds = mini();
  appt(ds, 'a1', {day: '2026-06-16', from: '10:00', to: '10:30'});
  appt(ds, 'a2', {day: '2026-06-16', from: '11:00', to: '11:30', status: 'cancelled'});
  const slots = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16'});
  // 9:00 9:15 9:30 | 10:30..11:30 (the cancelled 11:00 frees its time) | 13:00..17:30
  assert.deepStrictEqual(starts(slots), [...range(540, 570), ...range(630, 690), ...range(780, 1050)]);
  assert.strictEqual(slots.length, 27);
  assert.strictEqual(slots[0].startMs, at('2026-06-16', '09:00'));
  assert.strictEqual(slots[0].endMs, at('2026-06-16', '09:30'));
});

test('availability: a 15 minute buffer between bookings', () => {
  const ds = mini();
  appt(ds, 'a1', {day: '2026-06-16', from: '10:00', to: '10:30'});
  const slots = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16', bufferMin: 15});
  assert.deepStrictEqual(starts(slots), [...range(540, 555), ...range(645, 690), ...range(780, 1050)]);
  assert.strictEqual(slots.length, 25);
});

test('availability: time off removes its hour and the starts that would run into it', () => {
  const ds = mini();
  const slots = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-17'});
  // 14:00-15:00 off: starts 13:45 .. 14:45 are gone
  assert.deepStrictEqual(starts(slots), [...range(540, 690), ...range(780, 810), ...range(900, 1050)]);
  assert.strictEqual(slots.length, 25);
  const other = q.availableSlots(ds, {membershipId: 'm2', durationMin: 30, dayKey: '2026-06-17'});
  assert.strictEqual(other.length, 11 + 19);
});

test('availability: a holiday and a closed weekday give nothing', () => {
  const ds = mini();
  assert.deepStrictEqual(q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-19'}), []);
  assert.deepStrictEqual(q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-22'}), []);
  assert.strictEqual(q.isOpenDay(ds, 'S', '2026-06-19'), false);
  assert.strictEqual(q.isOpenDay(ds, 'S', '2026-06-18'), true);
});

test('availability: a long service needs the whole run inside one interval', () => {
  const ds = mini();
  const slots = q.availableSlots(ds, {membershipId: 'm1', durationMin: 120, dayKey: '2026-06-16'});
  // morning interval is 3 hours: 9:00, 9:15, ... 10:00; afternoon 13:00 ... 16:00
  assert.deepStrictEqual(starts(slots), [...range(540, 600), ...range(780, 960)]);
});

test('availability: slot hold blocks until it expires; minimum lead time hides the near future', () => {
  const ds = mini();
  const hold = {membershipId: 'm1', startMs: at('2026-06-16', '13:00'), endMs: at('2026-06-16', '13:30'), expiresAtMs: at('2026-06-16', '08:05')};
  const nowMs = at('2026-06-16', '08:00');
  const held = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16', holds: [hold], nowMs});
  assert.ok(!starts(held).includes(780) && !starts(held).includes(795) && starts(held).includes(810));
  const expired = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16', holds: [hold], nowMs: at('2026-06-16', '08:10')});
  assert.ok(starts(expired).includes(780));
  const lead = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16', nowMs: at('2026-06-16', '09:30'), minLeadMin: 60});
  assert.strictEqual(starts(lead)[0], 630);
});

test('availability: a chair held by another barber moves the slot to the free chair, or removes it with one chair', () => {
  const ds = mini();
  appt(ds, 'x1', {day: '2026-06-16', from: '10:30', to: '11:00', membershipId: 'm2', chairId: 'c1'});
  const slots = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16'});
  const s1030 = slots.find((s) => s.startMin === 630);
  assert.strictEqual(s1030.chairId, 'c2');
  assert.strictEqual(slots.find((s) => s.startMin === 540).chairId, 'c1');
  ds.chairs = ds.chairs.filter((c) => c.id === 'c1');
  const one = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16'});
  assert.ok(!starts(one).includes(630) && !starts(one).includes(645) && starts(one).includes(660));
});

test('availability: a basin is a second resource held for the whole service', () => {
  const ds = mini();
  ds.chairs.push({id: 'b1', shopId: 'S', name: 'Basin 1', kind: 'basin'});
  appt(ds, 'x1', {day: '2026-06-16', from: '10:00', to: '11:00', membershipId: 'm2', chairId: 'c2', basinId: 'b1'});
  const need = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16', needsBasin: true});
  assert.ok(!starts(need).includes(600) && !starts(need).includes(630) && starts(need).includes(660) && starts(need).includes(540) && !starts(need).includes(585));
  const without = q.availableSlots(ds, {membershipId: 'm1', durationMin: 30, dayKey: '2026-06-16'});
  assert.ok(starts(without).includes(600));
});

test('conflicts: barber, chair, time off, holiday, hours; back to back is fine; cancelled does not count; self is excluded', () => {
  const ds = mini();
  appt(ds, 'a1', {day: '2026-06-16', from: '10:00', to: '10:30'});
  appt(ds, 'a2', {day: '2026-06-16', from: '11:00', to: '11:30', status: 'no_show'});
  const base = {membershipId: 'm1', chairId: 'c1', basinId: null};
  const cand = (day, from, to, o = {}) => ({...base, startMs: at(day, from), endMs: at(day, to), ...o});
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '10:15', '10:45')).map((c) => c.kind), ['barber', 'chair']);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '10:15', '10:45', {membershipId: 'm2'})).map((c) => c.kind), ['chair']);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '10:30', '11:00')), []);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '09:30', '10:00')), []);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '11:00', '11:30')), []);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '10:00', '10:30', {excludeId: 'a1'})), []);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-17', '14:30', '15:30')).map((c) => c.kind), ['time_off']);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-19', '10:00', '10:30')).map((c) => c.kind), ['holiday']);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '12:15', '12:45')).map((c) => c.kind), ['hours']);
  assert.deepStrictEqual(q.findConflicts(ds, cand('2026-06-16', '08:30', '09:15')).map((c) => c.kind), ['hours']);
  assert.ok(q.hasConflict(ds, cand('2026-06-16', '10:15', '10:45')));
  assert.ok(!q.hasConflict(ds, cand('2026-06-16', '13:00', '13:30')));
});

const POLICY = {version: 1, freeCancelHours: 12, feeKind: 'fixed', feeValue: 1500, depositMaxPercent: 50, repeatNoShowCount: 2, repeatNoShowDays: 90, offerWindowMin: 30, shortNoticeWindowMin: 10};
const start = Date.UTC(2026, 5, 20, 15, 0);
const fee = (o) => q.cancellationFee({policy: POLICY, totalCents: 4000, depositCents: 2000, startMs: start, kind: 'cancel', cancelledAtMs: start - 13 * H, priorNoShows: 0, noticeSent: true, ...o});

test('cancellation fee: free up to the deadline, deposit refunded in full', () => {
  assert.deepStrictEqual(fee({}), {outcome: 'free', feeCents: 0, depositKeptCents: 0, depositRefundCents: 2000, reason: 'within_free_window'});
  assert.strictEqual(fee({cancelledAtMs: start - 12 * H}).outcome, 'free');
});

test('cancellation fee: after the deadline the fixed fee is kept from the deposit first', () => {
  const r = fee({cancelledAtMs: start - 12 * H + 1});
  assert.deepStrictEqual(r, {outcome: 'fee', feeCents: 1500, depositKeptCents: 1500, depositRefundCents: 500, reason: 'late_cancellation'});
  assert.strictEqual(fee({cancelledAtMs: start - 2 * H, depositCents: 0}).depositRefundCents, 0);
  assert.strictEqual(fee({cancelledAtMs: start - 2 * H, depositCents: 0}).depositKeptCents, 0);
});

test('cancellation fee: percent kind, capped at the price', () => {
  const late = start - H;
  assert.strictEqual(fee({policy: {...POLICY, feeKind: 'percent', feeValue: 5000}, cancelledAtMs: late}).feeCents, 2000);
  assert.strictEqual(fee({policy: {...POLICY, feeKind: 'percent', feeValue: 10000}, cancelledAtMs: late}).feeCents, 4000);
  assert.strictEqual(fee({policy: {...POLICY, feeKind: 'fixed', feeValue: 9000}, cancelledAtMs: late}).feeCents, 4000);
  assert.strictEqual(fee({policy: {...POLICY, feeKind: 'percent', feeValue: 3333}, cancelledAtMs: late, totalCents: 1001, depositCents: 0}).feeCents, 334);
});

test('cancellation fee: first no-show of a clean client is waived, a repeat one is charged, no notice means no fee', () => {
  const ns = {kind: 'no_show', cancelledAtMs: start + 20 * 60000};
  assert.deepStrictEqual(fee({...ns}), {outcome: 'waived', feeCents: 0, depositKeptCents: 0, depositRefundCents: 2000, reason: 'first_no_show'});
  assert.deepStrictEqual(fee({...ns, priorNoShows: 1}), {outcome: 'fee', feeCents: 1500, depositKeptCents: 1500, depositRefundCents: 500, reason: 'no_show'});
  assert.deepStrictEqual(fee({...ns, priorNoShows: 1, noticeSent: false}), {outcome: 'waived', feeCents: 0, depositKeptCents: 0, depositRefundCents: 2000, reason: 'no_notice'});
});

test('deposit: capped at 50 percent of the price and only when the policy asks for it', () => {
  assert.strictEqual(q.depositFor(POLICY, {totalCents: 4000, requestedCents: 3000}), 2000);
  assert.strictEqual(q.depositFor(POLICY, {totalCents: 4000, requestedCents: 1000}), 1000);
  assert.strictEqual(q.depositFor(POLICY, {totalCents: 4001, requestedCents: 3000}), 2001);
  assert.strictEqual(q.depositFor(POLICY, {totalCents: 0, requestedCents: 500}), 0);
});

test('two no-shows in 90 days make a deposit mandatory; an old one does not count', () => {
  const build = (extra) => {
    const ds = mini();
    ds.customers.push({id: 'k1', shopId: 'S'});
    appt(ds, 'n1', {day: '2026-05-01', from: '10:00', to: '10:30', customerId: 'k1', status: 'no_show'});
    appt(ds, 'n2', {day: '2026-03-10', from: '10:00', to: '10:30', customerId: 'k1', status: 'no_show'});
    if (extra) appt(ds, 'n3', {day: '2026-05-20', from: '10:00', to: '10:30', customerId: 'k1', status: 'no_show'});
    return ds;
  };
  const asOf = at('2026-06-15', '09:00');
  assert.strictEqual(q.priorNoShows(build(false), 'k1', asOf, 90), 1);
  assert.strictEqual(q.needsDeposit(build(false), 'k1', asOf, POLICY), false);
  assert.strictEqual(q.priorNoShows(build(true), 'k1', asOf, 90), 2);
  assert.strictEqual(q.needsDeposit(build(true), 'k1', asOf, POLICY), true);
  assert.strictEqual(q.needsDeposit(build(true), 'k1', at('2026-09-30', '09:00'), POLICY), false);
});

test('price chain: list, per-barber price, rule, agreement, bundle and club win in that order', () => {
  const ds = mini();
  ds.servicePrices.push({id: 'sp1', serviceId: 'sv30', membershipId: 'm1', priceCents: 4500, validFrom: null, validTo: null});
  const tue10 = at('2026-06-16', '10:00');
  const wed10 = at('2026-06-17', '10:00');
  const price = (o) => q.resolvePrice(ds, {serviceId: 'sv30', membershipId: 'm1', customerId: null, startMs: wed10, ...o});
  assert.deepStrictEqual(price({}), {priceCents: 4500, listCents: 4000, source: 'barber', ruleId: null, reason: 'barber_price'});
  assert.deepStrictEqual(price({membershipId: 'm2'}), {priceCents: 4000, listCents: 4000, source: 'list', ruleId: null, reason: 'list'});
  ds.priceRules.push({id: 'r1', shopId: 'S', name: 'Tuesday morning', weekdays: [2], fromMin: 540, toMin: 720, serviceIds: [], kind: 'discount', valueKind: 'percent', value: 1000, priority: 1, validFrom: '2026-06-01', validTo: '2026-06-30'});
  assert.deepStrictEqual(price({startMs: tue10}), {priceCents: 4050, listCents: 4000, source: 'rule', ruleId: 'r1', reason: 'Tuesday morning'});
  assert.strictEqual(price({startMs: wed10}).source, 'barber');
  assert.strictEqual(price({startMs: at('2026-07-07', '10:00')}).source, 'barber');
  // higher priority wins, a tie goes to the later start
  ds.priceRules.push({id: 'r2', shopId: 'S', name: 'Fixed off', weekdays: [], fromMin: 0, toMin: 1440, serviceIds: ['sv30'], kind: 'discount', valueKind: 'fixed', value: 500, priority: 2, validFrom: '2026-06-01', validTo: '2026-06-30'});
  assert.deepStrictEqual([price({startMs: tue10}).ruleId, price({startMs: tue10}).priceCents], ['r2', 4000]);
  ds.priceRules.push({id: 'r3', shopId: 'S', name: 'Same priority later', weekdays: [], fromMin: 0, toMin: 1440, serviceIds: [], kind: 'surcharge', valueKind: 'percent', value: 1000, priority: 2, validFrom: '2026-06-10', validTo: '2026-06-30'});
  assert.deepStrictEqual([price({startMs: tue10}).ruleId, price({startMs: tue10}).priceCents], ['r3', 4950]);
  ds.priceAgreements.push({id: 'ag1', customerId: 'k1', serviceId: 'sv30', kind: 'percent', value: 2000, reason: 'regular'});
  assert.deepStrictEqual(price({startMs: tue10, customerId: 'k1'}), {priceCents: 3600, listCents: 4000, source: 'agreement', ruleId: null, reason: 'regular'});
  ds.bundles.push({id: 'b1', shopId: 'S', name: 'Five cuts', serviceId: 'sv30', quantity: 5, priceCents: 15000, validDays: 180, expiry: 'expire'});
  ds.bundleBalances.push({id: 'bb1', bundleId: 'b1', customerId: 'k1', remaining: 2, purchasedAt: at('2026-05-01', '10:00'), expiresAt: at('2026-10-01', '10:00')});
  assert.deepStrictEqual(price({startMs: tue10, customerId: 'k1'}), {priceCents: 0, listCents: 4000, source: 'bundle', ruleId: null, reason: 'Five cuts'});
  ds.bundleBalances[0].remaining = 0;
  assert.strictEqual(price({startMs: tue10, customerId: 'k1'}).source, 'agreement');
  assert.deepStrictEqual(price({startMs: tue10, customerId: 'k1', club: {membershipId: 'cm1', left: 1}}), {priceCents: 0, listCents: 4000, source: 'club', ruleId: null, reason: 'club'});
  assert.strictEqual(price({startMs: tue10, customerId: 'k1', club: {membershipId: 'cm1', left: 0}}).source, 'agreement');
});

test('price rule validation: an end date is mandatory and may not precede the start', () => {
  const ok = {weekdays: [], fromMin: 0, toMin: 1440, kind: 'discount', valueKind: 'percent', value: 1000, priority: 1, validFrom: '2026-06-01', validTo: '2026-06-30'};
  assert.deepStrictEqual(q.validatePriceRule(ok), []);
  assert.deepStrictEqual(q.validatePriceRule({...ok, validTo: null}), ['end_date_required']);
  assert.deepStrictEqual(q.validatePriceRule({...ok, validTo: '2026-05-31'}), ['ends_before_start']);
  assert.deepStrictEqual(q.validatePriceRule({...ok, value: 1.5}), ['value_not_integer']);
});

function club(ds) {
  ds.clubPlans.push({id: 'pl1', shopId: 'S', name: 'Monthly cuts', priceCents: 12000, covers: [{serviceId: 'sv30', quantity: 2}], days: null, minIntervalDays: 0, active: true});
  const mk = (id, status, history) => ds.clubMemberships.push({id, planId: 'pl1', customerId: `k${id}`, status, priceCentsSnapshot: 12000, startedAt: at('2026-01-01', '10:00'), history});
  const t = (d) => at(d, '12:00');
  mk('c1', 'active', [{status: 'active', at: t('2026-01-01')}]);
  mk('c2', 'active', [{status: 'active', at: t('2026-02-01')}]);
  mk('c3', 'past_due', [{status: 'active', at: t('2026-01-01')}, {status: 'past_due', at: t('2026-06-12')}]);
  mk('c4', 'closed', [{status: 'active', at: t('2026-01-01')}, {status: 'past_due', at: t('2026-05-20')}, {status: 'suspended', at: t('2026-05-30')}, {status: 'closed', at: t('2026-06-10')}]);
  mk('c5', 'withdrawn', [{status: 'active', at: t('2026-02-01')}, {status: 'withdrawn', at: t('2026-06-05')}]);
  return ds;
}

test('club: status at an instant, MRR counts only active, past due is at risk', () => {
  const ds = club(mini());
  const cm = (id) => ds.clubMemberships.find((c) => c.id === id);
  assert.strictEqual(q.clubStatusAt(cm('c4'), at('2026-05-25', '12:00')), 'past_due');
  assert.strictEqual(q.clubStatusAt(cm('c4'), at('2026-06-01', '12:00')), 'suspended');
  assert.strictEqual(q.clubStatusAt(cm('c4'), at('2026-06-15', '12:00')), 'closed');
  assert.strictEqual(q.clubStatusAt(cm('c1'), at('2025-12-01', '12:00')), null);
  const asOf = at('2026-06-15', '12:00');
  assert.deepStrictEqual(q.mrr(ds, asOf), {mrrCents: 24000, atRiskCents: 12000, activeCount: 2, pastDueCount: 1});
  assert.deepStrictEqual(q.mrr(ds, at('2026-06-01', '12:00')), {mrrCents: 48000, atRiskCents: 0, activeCount: 4, pastDueCount: 0});
});

test('club: churn in basis points over a month', () => {
  const ds = club(mini());
  // live at 1 June: c1 c2 c3 c4 c5 (c4 is suspended but not closed); closed or withdrawn during June: c4, c5
  assert.deepStrictEqual(q.churn(ds, '2026-06', TZ), {liveAtStart: 5, left: 2, churnBps: 4000});
  assert.deepStrictEqual(q.churn(ds, '2026-07', TZ), {liveAtStart: 3, left: 0, churnBps: 0});
});

test('club dunning: retry every 3 days, suspended at 10, closed at 30', () => {
  const states = [0, 1, 9, 10, 29, 30, 45].map((d) => q.dunningState(d));
  assert.deepStrictEqual(states, ['past_due', 'past_due', 'past_due', 'suspended', 'suspended', 'closed', 'closed']);
  assert.deepStrictEqual(q.retryDays(30), [3, 6, 9]);
});

test('club coverage: quota per month, status gate, restrictions', () => {
  const ds = club(mini());
  const day = at('2026-06-16', '10:00');
  assert.deepStrictEqual(q.clubCoverage(ds, 'kc1', 'sv30', day), {membershipId: 'c1', left: 2});
  assert.deepStrictEqual(q.clubCoverage(ds, 'kc1', 'sv30', day, 1), {membershipId: 'c1', left: 1});
  assert.strictEqual(q.clubCoverage(ds, 'kc1', 'sv30', day, 2), null);
  assert.strictEqual(q.clubCoverage(ds, 'kc3', 'sv30', day), null);
  assert.strictEqual(q.clubCoverage(ds, 'kc4', 'sv30', day), null);
  assert.strictEqual(q.clubCoverage(ds, 'kc1', 'other', day), null);
  ds.clubUsage.push({id: 'u1', membershipId: 'c1', appointmentId: 'a', serviceId: 'sv30', period: '2026-06', at: day});
  assert.strictEqual(q.clubCoverage(ds, 'kc1', 'sv30', day).left, 1);
  assert.strictEqual(q.clubCoverage(ds, 'kc1', 'sv30', at('2026-07-01', '10:00')).left, 2);
  ds.clubPlans[0].days = [3];
  assert.strictEqual(q.clubCoverage(ds, 'kc1', 'sv30', day), null);
});

function kpiData() {
  const ds = mini();
  const pay = (id, ap, bill, tip) => ds.payments.push({id, appointmentId: ap, saleId: null, method: 'card', billCents: bill, tipCents: tip, amountCents: bill + tip, status: 'settled', settledAt: 1, providerFeeCents: 0});
  appt(ds, 'a1', {day: '2026-06-16', from: '10:00', to: '10:30', status: 'done', totalCents: 4000});
  appt(ds, 'a2', {day: '2026-06-16', from: '11:00', to: '12:00', status: 'done', totalCents: 6000});
  appt(ds, 'a3', {day: '2026-06-17', from: '10:00', to: '10:30', status: 'no_show', totalCents: 4000});
  appt(ds, 'a4', {day: '2026-06-17', from: '11:00', to: '11:30', status: 'cancelled'});
  appt(ds, 'a5', {day: '2026-06-18', from: '10:00', to: '10:30', status: 'confirmed', totalCents: 4000});
  pay('y1', 'a1', 4000, 600);
  pay('y2', 'a2', 6000, 0);
  ds.refunds.push({id: 'r1', paymentId: 'y2', cents: 1000, reason: 'courtesy', by: 'm1', at: 2});
  ds.appointmentFees.push({id: 'f1', appointmentId: 'a3', kind: 'no_show', outcome: 'fee', amountCents: 1500});
  return ds;
}

test('KPIs: revenue net of refunds, tips apart, no-show rate, utilisation', () => {
  const ds = kpiData();
  const k = q.kpis(ds, {fromDay: '2026-06-16', toDay: '2026-06-20', membershipId: 'm1'});
  assert.strictEqual(k.revenueCents, 9000);
  assert.strictEqual(k.tipsCents, 600);
  assert.strictEqual(k.feeRevenueCents, 1500);
  assert.deepStrictEqual(k.byStatus, {proposed: 0, confirmed: 1, in_service: 0, done: 2, no_show: 1, cancelled: 1});
  assert.strictEqual(k.noShowRateBps, 3333);
  assert.strictEqual(k.bookedMinutes, 120);
  assert.strictEqual(k.availableMinutes, 480 + 420 + 480 + 0 + 480);
  assert.strictEqual(k.utilisationBps, 645);
  assert.strictEqual(k.avgTicketCents, 4500);
});

test('KPIs: a window with nothing is zero, not NaN', () => {
  const k = q.kpis(kpiData(), {fromDay: '2026-08-03', toDay: '2026-08-04'});
  assert.strictEqual(k.revenueCents, 0);
  assert.strictEqual(k.noShowRateBps, 0);
  assert.strictEqual(k.avgTicketCents, 0);
});

test('past due: shop subscription and club members', () => {
  const ds = club(mini());
  ds.subscriptions.push({id: 'sub', shopId: 'S', plan: 'team', status: 'past_due', pastDueSince: at('2026-06-09', '12:00')});
  ds.subscriptionInvoices.push({id: 'i1', subscriptionId: 'sub', status: 'failed', amountCents: 4900});
  const r = q.pastDue(ds, at('2026-06-15', '12:00'));
  assert.deepStrictEqual(r, {subscription: {status: 'past_due', days: 6, step: 'past_due', openCents: 4900}, clubMembers: 1, clubSuspended: 0});
  ds.subscriptions[0].status = 'active';
  ds.subscriptions[0].pastDueSince = null;
  ds.subscriptionInvoices[0].status = 'paid';
  assert.deepStrictEqual(q.pastDue(ds, at('2026-06-15', '12:00')).subscription, {status: 'active', days: 0, step: null, openCents: 0});
});

function crm() {
  const ds = mini();
  const visit = (cu, day, total) => appt(ds, nid('v'), {day, from: '10:00', to: '10:30', customerId: cu, status: 'done', totalCents: total});
  const mk = (id, created) => ds.customers.push({id, shopId: 'S', createdAt: at(created, '10:00')});
  mk('k1', '2026-05-20'); visit('k1', '2026-05-25', 3000);
  mk('k2', '2025-12-01'); for (const d of ['2026-03-02', '2026-03-16', '2026-03-30', '2026-04-13', '2026-04-27', '2026-05-11', '2026-05-25', '2026-06-08']) visit('k2', d, 3500);
  mk('k3', '2025-12-01'); for (const d of ['2026-03-06', '2026-03-20', '2026-04-03', '2026-04-17', '2026-05-01']) visit('k3', d, 3500);
  mk('k4', '2025-12-01'); for (const d of ['2026-01-05', '2026-01-19', '2026-02-02']) visit('k4', d, 3500);
  mk('k5', '2025-12-01'); for (const d of ['2026-03-27', '2026-04-10', '2026-04-24', '2026-05-08', '2026-05-22', '2026-06-05']) visit('k5', d, 10000);
  mk('k6', '2025-12-01'); for (const d of ['2026-05-02', '2026-06-01']) visit('k6', d, 3500);
  ds.segmentPolicies.push({id: 'sp', shopId: 'S', ...m.DEFAULT_SEGMENT_POLICY});
  return ds;
}

test('segments: new, loyal, at risk, lost and high value on paper', () => {
  const ds = crm();
  const s = q.segments(ds, at('2026-06-15', '09:00'));
  assert.deepStrictEqual(s.new, ['k1']);
  assert.deepStrictEqual(s.loyal, ['k2', 'k5']);
  assert.deepStrictEqual(s.at_risk, ['k3']);
  assert.deepStrictEqual(s.lost, ['k4']);
  assert.deepStrictEqual(s.high_value, ['k5']);
  assert.strictEqual(q.segmentOf(ds, 'k6', at('2026-06-15', '09:00')).length, 0);
  assert.deepStrictEqual(q.segmentOf(ds, 'k5', at('2026-06-15', '09:00')), ['loyal', 'high_value']);
  assert.strictEqual(q.SEGMENT_ALIASES.lapsed, 'lost');
  assert.strictEqual(q.SEGMENT_ALIASES.vip, 'high_value');
});

test('campaign audience: consent only, one message per 7 days per customer', () => {
  const ds = crm();
  ds.customers.find((c) => c.id === 'k3').consent = {marketing: true};
  ds.customers.find((c) => c.id === 'k4').consent = {marketing: false};
  ds.customers.find((c) => c.id === 'k2').consent = {marketing: true};
  const asOf = at('2026-06-15', '09:00');
  assert.deepStrictEqual(q.campaignAudience(ds, {segment: 'at_risk', asOfMs: asOf}), ['k3']);
  assert.deepStrictEqual(q.campaignAudience(ds, {segment: 'lost', asOfMs: asOf}), []);
  ds.campaigns.push({id: 'cm1', shopId: 'S', name: 'Earlier', segment: 'loyal', sentAt: asOf - 3 * 24 * H, recipientIds: ['k3']});
  assert.deepStrictEqual(q.campaignAudience(ds, {segment: 'at_risk', asOfMs: asOf}), []);
  assert.deepStrictEqual(q.campaignAudience(ds, {segment: 'at_risk', asOfMs: asOf + 5 * 24 * H}), ['k3']);
});

test('payout reconciliation: lines, provider fees and payouts agree to the cent', () => {
  const ds = mini();
  ds.payments.push({id: 'y1', appointmentId: 'a1', method: 'card', billCents: 4000, tipCents: 600, amountCents: 4600, status: 'settled', providerFeeCents: 134, platformFeeCents: 0, settledAt: 1, payoutAt: 2});
  ds.paymentLines.push({id: 'l1', paymentId: 'y1', kind: 'service', membershipId: null, amountCents: 4000, providerFeeCents: 117, payoutId: 'po1'});
  ds.paymentLines.push({id: 'l2', paymentId: 'y1', kind: 'tip', membershipId: 'm1', amountCents: 600, providerFeeCents: 17, payoutId: 'po2'});
  ds.payouts.push({id: 'po1', shopId: 'S', membershipId: null, payoutDay: '2026-06-18', grossCents: 4000, providerFeeCents: 117, platformFeeCents: 0, netCents: 3883, lineCount: 1});
  ds.payouts.push({id: 'po2', shopId: 'S', membershipId: 'm1', payoutDay: '2026-06-18', grossCents: 600, providerFeeCents: 17, platformFeeCents: 0, netCents: 583, lineCount: 1});
  const r = q.reconcilePayouts(ds);
  assert.deepStrictEqual([r.ok, r.grossCents, r.providerFeeCents, r.netCents, r.problems], [true, 4600, 134, 4466, []]);
  assert.deepStrictEqual(r.byBeneficiary.map((b) => [b.membershipId, b.netCents]), [[null, 3883], ['m1', 583]]);
  ds.payouts[0].grossCents = 4001;
  const bad = q.reconcilePayouts(ds);
  assert.strictEqual(bad.ok, false);
  assert.ok(bad.problems.some((p) => p.startsWith('po1:')));
});

test('commission preview: percent of the charged price, tip excluded, refund reverses proportionally', () => {
  const ds = kpiData();
  ds.commissionRules.push({id: 'cr1', membershipId: 'm1', kind: 'percent', percentBps: 4000, validFrom: null});
  const p = q.commissionPreview(ds, {fromDay: '2026-06-16', toDay: '2026-06-20'});
  assert.deepStrictEqual(p.lines.map((l) => [l.appointmentId, l.baseCents, l.refundedCents, l.commissionCents]), [['a1', 4000, 0, 1600], ['a2', 6000, 1000, 2000]]);
  assert.deepStrictEqual([p.baseCents, p.commissionCents, p.estimate], [9000, 3600, true]);
  ds.commissionPeriods.push({id: 'pe1', shopId: 'S', startDay: '2026-06-16', endDay: '2026-06-20', status: 'preview'});
  ds.commissionLines.push({id: 'cl1', periodId: 'pe1', appointmentId: 'a1', membershipId: 'm1', baseCents: 4000, refundedCents: 0, rateBps: 4000, commissionCents: 1600});
  ds.commissionLines.push({id: 'cl2', periodId: 'pe1', appointmentId: 'a2', membershipId: 'm1', baseCents: 6000, refundedCents: 1000, rateBps: 4000, commissionCents: 2000});
  assert.deepStrictEqual(q.reconcileCommission(ds, 'pe1'), {ok: true, problems: []});
  ds.commissionLines[1].commissionCents = 2400;
  assert.strictEqual(q.reconcileCommission(ds, 'pe1').ok, false);
});

function waitlist() {
  const ds = mini();
  appt(ds, 'cx', {day: '2026-06-16', from: '14:00', to: '15:00', customerId: 'k9', status: 'cancelled'});
  const e = (id, customerId, createdAt, o = {}) => ds.waitlistEntries.push({id, customerId, serviceIds: ['sv30'], fromDay: '2026-06-16', toDay: '2026-06-18', membershipId: null, status: 'waiting', createdAt, appointmentId: null, ...o});
  ds.services.push({id: 'sv90', shopId: 'S', name: 'Colour', category: 'colour', durationMin: 90, priceCents: 9000, active: true, waitMin: 0});
  e('e5', 'k5', 5000);
  e('e1', 'k1', 1000);
  e('e2', 'k2', 2000, {serviceIds: ['sv90']});
  e('e3', 'k3', 3000, {fromDay: '2026-06-17', toDay: '2026-06-20'});
  e('e4', 'k4', 4000, {membershipId: 'm2'});
  e('e6', 'k9', 500);
  e('e7', 'k6', 700, {status: 'left'});
  return ds;
}

test('waitlist: first in line among entries that fit the day, barber, duration and are still waiting', () => {
  const ds = waitlist();
  const slot = {membershipId: 'm1', startMs: at('2026-06-16', '14:00'), endMs: at('2026-06-16', '15:00'), sourceAppointmentId: 'cx', origin: 'cancellation', asOfMs: at('2026-06-15', '10:00')};
  assert.deepStrictEqual(q.matchWaitlist(ds, slot).map((e) => e.id), ['e1', 'e5']);
  assert.deepStrictEqual(q.matchWaitlist(ds, {...slot, skipEntryIds: ['e1']}).map((e) => e.id), ['e5']);
  assert.deepStrictEqual(q.matchWaitlist(ds, {...slot, origin: 'conflict'}), []);
});

test('waitlist offer window: 30 minutes, 10 when the slot is within 24 hours', () => {
  const ds = waitlist();
  const slot = {membershipId: 'm1', startMs: at('2026-06-16', '14:00'), endMs: at('2026-06-16', '15:00'), sourceAppointmentId: 'cx', origin: 'cancellation'};
  const far = q.buildOffer(ds, {...slot, asOfMs: at('2026-06-15', '10:00')}, 'e1', POLICY);
  assert.deepStrictEqual([far.windowMin, far.expiresAt - far.offeredAt, far.result, far.entryId], [30, 30 * 60000, 'open', 'e1']);
  const near = q.buildOffer(ds, {...slot, asOfMs: at('2026-06-16', '09:00')}, 'e1', POLICY);
  assert.deepStrictEqual([near.windowMin, near.expiresAt - near.offeredAt], [10, 600000]);
});

test('agenda: a barber day sorted with its free gaps, and the week around it', () => {
  const ds = mini();
  ds.customers.push({id: 'k1', shopId: 'S', firstName: 'Ada', lastName: 'Quill'});
  appt(ds, 'a2', {day: '2026-06-16', from: '11:00', to: '11:30', customerId: 'k1'});
  appt(ds, 'a1', {day: '2026-06-16', from: '10:00', to: '10:30', customerId: 'k1', status: 'done'});
  appt(ds, 'a3', {day: '2026-06-16', from: '13:00', to: '14:00', status: 'cancelled'});
  ds.appointmentItems.push({id: 'it1', appointmentId: 'a1', serviceId: 'sv30', nameSnapshot: 'Cut', priceCentsSnapshot: 4000, durationMinSnapshot: 30, source: 'list'});
  const day = q.dayAgenda(ds, 'm1', '2026-06-16');
  assert.deepStrictEqual(day.entries.map((e) => e.id), ['a1', 'a2']);
  assert.deepStrictEqual(day.entries[0].items.map((i) => i.nameSnapshot), ['Cut']);
  assert.strictEqual(day.entries[0].customerName, 'Ada Quill');
  assert.deepStrictEqual(day.gaps.map((g) => [g.startMin, g.endMin]), [[540, 600], [630, 660], [690, 720], [780, 1080]]);
  const week = q.weekAgenda(ds, 'm1', '2026-06-18');
  assert.deepStrictEqual(week.days.map((d) => d.dayKey), ['2026-06-15', '2026-06-16', '2026-06-17', '2026-06-18', '2026-06-19', '2026-06-20', '2026-06-21']);
  assert.deepStrictEqual(week.days.map((d) => d.entries.length), [0, 2, 0, 0, 0, 0, 0]);
});

test('customer history: newest first with totals', () => {
  const ds = kpiData();
  ds.customers.push({id: 'k1', shopId: 'S', firstName: 'Ada', lastName: 'Quill'});
  for (const a of ds.appointments) if (a.id !== 'a4') a.customerId = 'k1';
  const h = q.customerHistory(ds, 'k1');
  assert.deepStrictEqual(h.visits.map((v) => v.id), ['a5', 'a3', 'a2', 'a1']);
  assert.deepStrictEqual([h.doneCount, h.noShowCount, h.lifetimeCents, h.lastDoneAt], [2, 1, 10000, ds.appointments[1].startMs]);
});

test('low stock: at or below the minimum', () => {
  const ds = blank();
  ds.products.push({id: 'p1', stock: 3, minStock: 3}, {id: 'p2', stock: 4, minStock: 3}, {id: 'p3', stock: 0, minStock: 2});
  assert.deepStrictEqual(q.lowStock(ds).map((p) => p.id), ['p1', 'p3']);
});

test('duplicates: customers that share a phone number', () => {
  const ds = blank();
  ds.customers.push({id: 'a', phone: '555-1'}, {id: 'b', phone: '555-2'}, {id: 'c', phone: '555-1'}, {id: 'd', phone: null});
  assert.deepStrictEqual(q.findDuplicates(ds), [['a', 'c']]);
});

test('queries are memoised per dataset object and recompute for a new one', () => {
  const ds = mini();
  assert.strictEqual(q.index(ds), q.index(ds));
  assert.notStrictEqual(q.index(ds), q.index(mini()));
});
