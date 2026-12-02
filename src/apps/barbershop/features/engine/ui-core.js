'use strict';
/**
 * Pure glue between the Barber Suite engine and its screens. No React, no clock, no dataset mutation.
 *
 * The dataset is immutable (queries.js memoises its indexes on the dataset object). Anything the client does in
 * a session (a new booking, a rival who grabs a slot) is an OVERLAY of holds that is fed back into the engine
 * calls: `availableSlots` takes `holds`, and `confirmCheck` checks a candidate against the engine and the overlay.
 */
const m = require('./model');
const q = require('./queries');
const t = require('../../tenants');

const MIN = 60000;
const HOUR = 3600000;

/** First open day at or after `fromDay`, looking at most `maxDays` days ahead (0 = only `fromDay`). `null` when none. */
function nextOpenDay(ds, fromDay, maxDays = 21) {
  const shopId = ds.shops[0].id;
  for (let i = 0; i <= maxDays; i += 1) {
    const day = m.addDays(fromDay, i);
    if (q.isOpenDay(ds, shopId, day)) return day;
  }
  return null;
}

/**
 * The simulated "now" and the first day a client can book. `nowMs` is always the engine anchor. The anchor is a
 * Monday 09:00 UTC, when most shops are closed, so the first bookable day falls forward to the next open day.
 */
function bookingStart(ds) {
  const dayKey = nextOpenDay(ds, ds.meta.nowDay) || ds.meta.nowDay;
  return {nowMs: ds.meta.nowMs, dayKey, fellBack: dayKey !== ds.meta.nowDay};
}

const CARD = {proposed: 'scheduled', confirmed: 'confirmed', in_service: 'inService', done: 'done', no_show: 'noShow', cancelled: 'cancelled'};
/** Engine status to the AppointmentCard vocabulary. */
function cardStatus(status) { return CARD[status] || 'scheduled'; }

/** Staff that take bookings, in the engine's rank order. */
function barbersOf(ds) {
  return ds.memberships.filter((x) => x.roles.includes('barber') && x.status === 'active').sort((a, b) => (a.rank || 0) - (b.rank || 0));
}

/** A hold that never expires inside the session: a booking of the client, or a rival. */
function holdOf({membershipId, startMs, endMs}) { return {membershipId, startMs, endMs, expiresAtMs: Infinity}; }

/**
 * Free starts for a service length across one or more barbers. The first barber (in the order given) that is free
 * at a time wins it; the result is unique by start time and sorted.
 */
function slotsFor(ds, {membershipIds, durationMin, dayKey, nowMs, holds = [], needsBasin = false}) {
  const minLeadMin = ds.bookingPolicies[0] ? ds.bookingPolicies[0].minLeadMin : 0;
  const byStart = new Map();
  for (const membershipId of membershipIds) {
    for (const s of q.availableSlots(ds, {membershipId, durationMin, dayKey, nowMs, minLeadMin, holds, needsBasin})) if (!byStart.has(s.startMs)) byStart.set(s.startMs, s);
  }
  return [...byStart.values()].sort((a, b) => a.startMs - b.startMs);
}

/** Policy version in force when a booking was made. */
function policyAt(ds, version) { return ds.cancellationPolicies.find((p) => p.version === version) || ds.cancellationPolicies[ds.cancellationPolicies.length - 1]; }

/**
 * Price the chosen services at the chosen start. Every item snapshots its resolved price (with the reason when it
 * differs from the list), and the deposit follows the shop's policy cap and the client's no-show history.
 */
function quote(ds, {serviceIds, membershipId, customerId, startMs, club = null, nowMs = ds.meta.nowMs}) {
  const services = new Map(ds.services.map((s) => [s.id, s]));
  const items = serviceIds.map((id) => {
    const s = services.get(id);
    const p = q.resolvePrice(ds, {serviceId: id, membershipId, customerId, startMs, club});
    return {serviceId: id, name: s.name, durationMin: s.durationMin, priceCents: p.priceCents, listCents: p.listCents, source: p.source, reason: p.reason, needsBasin: s.needsBasin};
  });
  const totalCents = items.reduce((a, i) => a + i.priceCents, 0);
  const policy = ds.cancellationPolicies[ds.cancellationPolicies.length - 1];
  const spec = t.bySlug(ds.meta.slug);
  const asked = spec ? m.pct(totalCents, spec.behavior.depositBps) : 0;
  const forced = customerId && q.needsDeposit(ds, customerId, nowMs, policy) ? m.pct(totalCents, 5000) : 0;
  const depositCents = totalCents > 0 ? q.depositFor(policy, {totalCents, requestedCents: Math.max(asked, forced)}) : 0;
  return {items, totalCents, listCents: items.reduce((a, i) => a + i.listCents, 0), durationMin: items.reduce((a, i) => a + i.durationMin, 0), needsBasin: items.some((i) => i.needsBasin), depositCents, policyVersion: policy.version};
}

const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;

/**
 * Last check before a booking is accepted: the engine's conflicts (hours, holiday, time off, barber, chair, basin)
 * plus the overlay (own bookings and rivals). Returns `{ok, conflicts}`.
 */
function confirmCheck(ds, cand, overlay) {
  const conflicts = q.findConflicts(ds, {membershipId: cand.membershipId, chairId: cand.chairId || null, basinId: cand.basinId || null, startMs: cand.startMs, endMs: cand.endMs});
  for (const h of overlay.holds || []) {
    if (h.membershipId === cand.membershipId && overlaps(cand.startMs, cand.endMs, h.startMs, h.endMs)) { conflicts.push({kind: 'barber', id: null}); break; }
  }
  return {ok: conflicts.length === 0, conflicts};
}

/**
 * What cancelling costs, shown before the client confirms. `freeUntilMs` is the deadline for a free cancellation;
 * `fee` is the engine result (free, fee or waived) with the deposit split between kept and refunded.
 */
function cancelPreview(ds, appt, nowMs) {
  const policy = policyAt(ds, appt.policyVersion);
  const priorNoShows = appt.customerId ? q.priorNoShows(ds, appt.customerId, nowMs, policy.repeatNoShowDays) : 0;
  const fee = q.cancellationFee({policy, totalCents: appt.totalCents, depositCents: appt.depositCents || 0, startMs: appt.startMs, kind: 'cancel', cancelledAtMs: nowMs, priorNoShows, noticeSent: true});
  return {fee, freeUntilMs: appt.startMs - policy.freeCancelHours * HOUR, freeCancelHours: policy.freeCancelHours, policy};
}

const subtract = (ivs, busy) => {
  let out = ivs.map((i) => ({startMin: i.startMin, endMin: i.endMin}));
  for (const b of [...busy].sort((x, y) => x.startMin - y.startMin)) {
    out = out.flatMap((i) => {
      if (b.endMin <= i.startMin || b.startMin >= i.endMin) return [i];
      const parts = [];
      if (b.startMin > i.startMin) parts.push({startMin: i.startMin, endMin: b.startMin});
      if (b.endMin < i.endMin) parts.push({startMin: b.endMin, endMin: i.endMin});
      return parts;
    });
  }
  return out;
};

/**
 * One barber's day as minutes from local midnight: `work` (the working intervals), `busy` (booked visits and holds)
 * and `free` (work minus busy, on the shop's slot step). The Day Ribbon draws this.
 */
function ribbon(ds, membershipId, dayKey, overlay) {
  const tz = ds.shops[0].tz;
  const step = ds.bookingPolicies[0] ? ds.bookingPolicies[0].slotStepMin : 15;
  const agenda = q.dayAgenda(ds, membershipId, dayKey);
  const work = q.workIntervals(ds, membershipId, dayKey).map((i) => ({startMin: i.startMin, endMin: i.endMin}));
  const busy = agenda.entries.filter((a) => m.isActive(a.status)).map((a) => {
    const s = m.localParts(tz, a.startMs).minuteOfDay;
    return {startMin: s, endMin: s + Math.round((a.endMs - a.startMs) / MIN)};
  });
  for (const h of (overlay && overlay.holds) || []) {
    if (h.membershipId !== membershipId || m.localDayKey(tz, h.startMs) !== dayKey) continue;
    const s = m.localParts(tz, h.startMs).minuteOfDay;
    busy.push({startMin: s, endMin: s + Math.round((h.endMs - h.startMs) / MIN)});
  }
  busy.sort((a, b) => a.startMin - b.startMin);
  return {dayKey, step, work, busy, free: subtract(work, busy).filter((i) => i.endMin - i.startMin >= step)};
}

/**
 * Nearest valid start (minutes) for a block of `durationMin` on the step grid inside the free bands, for a drop at
 * `minute`. `null` when no band is long enough.
 */
function snapStart(free, durationMin, step, minute) {
  let best = null;
  for (const iv of free) {
    for (let s = Math.ceil(iv.startMin / step) * step; s + durationMin <= iv.endMin; s += step) {
      if (best === null || Math.abs(s - minute) < Math.abs(best - minute)) best = s;
    }
  }
  return best;
}

/** 1-based place in the queue for a freed slot: the waiting clients the engine would offer it to before this one. */
function queuePosition(ds, {membershipId, startMs, endMs, createdAtMs}) {
  const ahead = q.matchWaitlist(ds, {membershipId, startMs, endMs, origin: 'cancellation', sourceCustomerId: null, asOfMs: createdAtMs});
  return ahead.length + 1;
}

/**
 * One action at a time (a double press must not book twice). `run(fn)` starts `fn(release)` unless a run is in flight and
 * returns whether it started. The run stays in flight until `fn` calls `release`; if `fn` throws, the gate is released
 * at once and the error propagates, so a failure before the work is scheduled never locks the button.
 */
function singleFlight() {
  let busy = false;
  const release = () => { busy = false; };
  return {
    run(fn) {
      if (busy) return false;
      busy = true;
      try { fn(release); } catch (e) { busy = false; throw e; }
      return true;
    },
  };
}

/**
 * Accepting a waitlist offer: true only while `read()` (the live state, not a render snapshot) still holds this offer.
 * The first accept clears the offer in the store, so a second accept from a stale handler gets false and books nothing.
 */
function claimOffer(read, offer) {
  const cur = read();
  return !!cur && cur.entryId === offer.entryId && cur.startMs === offer.startMs;
}

module.exports = {singleFlight, claimOffer, nextOpenDay, bookingStart, cardStatus, barbersOf, holdOf, slotsFor, policyAt, quote, confirmCheck, cancelPreview, ribbon, snapStart, queuePosition};
