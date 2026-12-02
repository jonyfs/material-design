/*
 * Barber Suite dataset generator. Deterministic: the same options give the same dataset (seeded mulberry32 from the shared
 * fixtures, no Date.now, no Math.random). One tenant at a time (generateTenant) so a UI can load just the active shop;
 * generateAll and createWorld wrap it. All data is invented, ASCII only, and money is integer minor units.
 *
 * "Now" is a single instant (ANCHOR_ISO). Everything before it is history, everything after it is booked ahead.
 * Appointments are placed first (priority: standing series, then regular visits), so the no-overlap and in-hours rules hold
 * by construction; integrity.test.js re-checks them independently. Commission rows are an ESTIMATE, not a ledger.
 */
const fx = require('../../../_shared/fixtures-core');
const m = require('./model');
const q = require('./queries');
const T = require('../../tenants');

const ANCHOR_ISO = '2026-06-15T09:00:00.000Z';
const DEFAULT_SEED = 'barber-suite';
const MIN = 60000;
const H = 3600000;
const DAY = 86400000;
const LARGE_TOTAL = 1500;
const RATE_SCALE = 0.6;

function normalize(opts = {}) {
  const anchorMs = opts.anchor === undefined ? Date.parse(ANCHOR_ISO) : typeof opts.anchor === 'number' ? opts.anchor : Date.parse(opts.anchor);
  if (!Number.isFinite(anchorMs)) throw new Error('anchor must be an ISO date or epoch ms');
  return {window: opts.window === 'large' ? 'large' : 'default', anchorMs, seed: opts.seed === undefined ? DEFAULT_SEED : String(opts.seed)};
}
/** Clients of a tenant: the study counts for the default window, scaled to 1500 in total for the large one. */
function clientCount(slug, window) {
  if (window !== 'large') return T.bySlug(slug).clients;
  const base = T.TENANTS.reduce((s, t) => s + t.clients, 0);
  return Math.round((T.bySlug(slug).clients * LARGE_TOTAL) / base);
}
function addMonths(dayKey, n) {
  const [y, mo, d] = [Number(dayKey.slice(0, 4)), Number(dayKey.slice(5, 7)), Number(dayKey.slice(8, 10))];
  const t = (y * 12 + (mo - 1)) + n;
  const ny = Math.floor(t / 12);
  const nm = (t % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
const round100 = (n) => m.roundDiv(n, 100) * 100;
const round50 = (n) => m.roundDiv(n, 50) * 50;

function generateTenant(slug, opts = {}) {
  const o = normalize(opts);
  const spec = T.bySlug(slug);
  if (!spec) throw new Error(`unknown tenant ${slug}`);
  const {tz, code, behavior: B} = spec;
  const R = (name) => fx.rng(`${o.seed}:${slug}:${name}`);
  const next = m.idFactory(code);
  const nowMs = o.anchorMs;
  const nowDay = m.localDayKey(tz, nowMs);
  const fromDay = addMonths(nowDay, o.window === 'large' ? -12 : -6);
  const toDay = addMonths(nowDay, 3);
  const fromMs = m.startOfLocalDay(tz, fromDay);
  const dayOf = (ms) => m.localDayKey(tz, ms);

  const ds = {};
  for (const e of m.ENTITIES) ds[e.key] = [];
  ds.meta = {version: 1, slug, code, seed: o.seed, window: o.window, anchorMs: nowMs, nowMs, nowDay, fromDay, toDay};
  const add = (key, row) => { ds[key].push(row); return row; };

  const rS = R('structure');
  const pickOf = (r, list) => list[Math.floor(r() * list.length)];
  const rint = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const weighted = (r, items, wf) => {
    let total = 0;
    for (const it of items) total += wf(it);
    let x = r() * total;
    for (const it of items) { x -= wf(it); if (x < 0) return it; }
    return items[items.length - 1];
  };
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

  // ------------------------------------------------------------ shop, policies, theme
  const shop = add('shops', {id: next('shop'), name: spec.name, slug, code, archetype: spec.archetype, tagline: spec.tagline, city: spec.city, tz, currency: spec.currency, operatingModel: spec.operatingModel, plan: spec.plan});
  add('shopThemes', {id: next('theme'), shopId: shop.id, ...spec.theme});
  add('bookingPolicies', {id: next('bp'), shopId: shop.id, ...m.DEFAULT_BOOKING_POLICY});
  const P = spec.policy;
  const polBase = {shopId: shop.id, freeCancelHours: P.freeCancelHours, feeKind: P.feeKind, depositMaxPercent: P.depositMaxPercent, repeatNoShowCount: 2, repeatNoShowDays: 90, offerWindowMin: 30, shortNoticeWindowMin: 10, serviceOverrides: []};
  if (P.oldFeeValue !== P.feeValue) {
    add('cancellationPolicies', {id: next('cp'), version: 1, validFromMs: 0, feeValue: P.oldFeeValue, ...polBase});
    add('cancellationPolicies', {id: next('cp'), version: 2, validFromMs: nowMs - 90 * DAY, feeValue: P.feeValue, ...polBase});
  } else add('cancellationPolicies', {id: next('cp'), version: 1, validFromMs: 0, feeValue: P.feeValue, ...polBase});
  const policyAt = (ms) => { let p = ds.cancellationPolicies[0]; for (const x of ds.cancellationPolicies) if (x.validFromMs <= ms) p = x; return p; };
  add('segmentPolicies', {id: next('sg'), shopId: shop.id, ...m.DEFAULT_SEGMENT_POLICY});

  // ------------------------------------------------------------ chairs, staff, hours
  const nChairs = spec.chairs;
  for (let i = 0; i < nChairs; i++) add('chairs', {id: next('ch'), shopId: shop.id, name: `Chair ${i + 1}`, kind: 'chair'});
  for (let i = 0; i < spec.basins; i++) add('chairs', {id: next('ch'), shopId: shop.id, name: `Basin ${i + 1}`, kind: 'basin'});
  const chairIds = ds.chairs.filter((c) => c.kind === 'chair').map((c) => c.id);
  const basinIds = ds.chairs.filter((c) => c.kind === 'basin').map((c) => c.id);
  const openDays = Object.keys(spec.hours).map(Number).sort((a, b) => a - b);
  for (const wd of openDays) add('businessHours', {id: next('bh'), shopId: shop.id, weekday: wd, intervals: spec.hours[wd]});
  const SHAPES = ['cookie6', 'sunny', 'clover4', 'pill', 'gem', 'softBurst', 'flower', 'arch'];
  const barbers = [];
  spec.team.forEach(([first, last, roles, kind], i) => {
    const person = add('people', {id: next('pe'), firstName: first, lastName: last, email: `${first}.${last}`.toLowerCase() + '@example.com', phone: `555-0${100 + i}-${code.length}${i}`});
    const isBarber = roles.includes('barber');
    const mem = add('memberships', {id: next('me'), shopId: shop.id, personId: person.id, roles, employmentKind: kind, status: 'active', chairId: isBarber ? chairIds[barbers.length % chairIds.length] : null, specialties: [], shapeId: SHAPES[i % SHAPES.length]});
    if (isBarber) barbers.push(mem);
  });
  const LEVEL = [0.9, 0.6, 0.35, 0.1, 0.5];
  barbers.forEach((b, bi) => {
    const off = bi % 2 === 1 && openDays.length >= 5 ? openDays[(bi * 3) % openDays.length] : -1;
    for (const wd of openDays) {
      if (wd === off) continue;
      for (const iv of spec.hours[wd]) add('workScheduleSlots', {id: next('ws'), membershipId: b.id, weekday: wd, startMin: iv.startMin, endMin: iv.endMin, validFrom: null, validTo: null});
    }
    b.rank = bi;
    const rate = b.employmentKind === 'employee' ? 4500 + 250 * (bi % 4) : b.employmentKind === 'chair_renter' ? 10000 : 0;
    add('commissionRules', {id: next('cr'), membershipId: b.id, kind: 'percent', percentBps: rate, validFrom: null, employment: b.employmentKind, chairRentCents: b.employmentKind === 'chair_renter' ? spec.chairRentCents : 0});
  });
  const owner = ds.memberships.find((x) => x.roles.includes('owner'));
  const yearA = Number(fromDay.slice(0, 4));
  const yearB = Number(toDay.slice(0, 4));
  const hseen = new Set();
  for (let y = yearA; y <= yearB; y++) for (const [md, name] of T.HOLIDAYS) {
    const dk = `${y}-${md}`;
    if (dk >= fromDay && dk <= toDay && !hseen.has(dk)) { hseen.add(dk); add('holidays', {id: next('ho'), shopId: shop.id, dayKey: dk, name, closed: true}); }
  }
  const holidaySet = new Set(ds.holidays.map((h) => h.dayKey));
  const openDayList = m.dayRange(fromDay, toDay).filter((d) => openDays.includes(m.weekdayOf(d)) && !holidaySet.has(d));
  for (const b of barbers) {
    const vStart = rint(rS, 5, openDayList.length - 12);
    const vDays = openDayList.slice(vStart, vStart + 5);
    add('timeOff', {id: next('to'), membershipId: b.id, startMs: m.startOfLocalDay(tz, vDays[0]), endMs: m.endOfLocalDay(tz, vDays[4]), reason: 'vacation'});
    for (let k = 0; k < 3; k++) {
      const d = openDayList[rint(rS, 0, openDayList.length - 1)];
      if (k === 0) add('timeOff', {id: next('to'), membershipId: b.id, startMs: m.zonedToUtc(tz, d, 13 * 60), endMs: m.zonedToUtc(tz, d, 17 * 60), reason: 'course'});
      else add('timeOff', {id: next('to'), membershipId: b.id, startMs: m.startOfLocalDay(tz, d), endMs: m.endOfLocalDay(tz, d), reason: 'day_off'});
    }
  }

  // ------------------------------------------------------------ catalogue and prices
  const svcByKey = {};
  for (const [key, name, category, dur, lo, hi, w, basin, wait] of spec.services) {
    const s = add('services', {id: next('sv'), shopId: shop.id, key, name, category, durationMin: dur, priceCents: round100((lo + hi) / 2), minCents: lo, maxCents: hi, weight: w, active: true, waitMin: wait, needsBasin: basin, addonIds: [], clubCovered: false});
    svcByKey[key] = s;
  }
  const svcAll = ds.services;
  for (const [name, price, dur] of spec.addons) {
    const a = add('addons', {id: next('ad'), shopId: shop.id, name, priceCents: price, durationMin: dur, serviceIds: svcAll.map((s) => s.id)});
    for (const s of svcAll) s.addonIds.push(a.id);
  }
  for (const s of svcAll) {
    if (s.minCents === s.maxCents) continue;
    barbers.forEach((b, bi) => {
      const p = round100(s.minCents + (s.maxCents - s.minCents) * LEVEL[bi % LEVEL.length]);
      if (p !== s.priceCents) add('servicePrices', {id: next('sp'), serviceId: s.id, membershipId: b.id, priceCents: p, validFrom: null, validTo: null});
    });
  }
  const d60 = (n) => m.addDays(nowDay, n);
  add('priceRules', {id: next('pr'), shopId: shop.id, name: 'Quiet hours', weekdays: [openDays[0]], fromMin: spec.hours[openDays[0]][0].startMin, toMin: spec.hours[openDays[0]][0].startMin + 180, serviceIds: [], kind: 'discount', valueKind: 'percent', value: 1000, priority: 1, validFrom: d60(-60), validTo: d60(60)});
  add('priceRules', {id: next('pr'), shopId: shop.id, name: 'Saturday peak', weekdays: [6], fromMin: 660, toMin: 900, serviceIds: [], kind: 'surcharge', valueKind: 'percent', value: 500, priority: 1, validFrom: d60(-30), validTo: d60(30)});
  for (const [name, key, qty, price, validDays] of spec.bundles) add('bundles', {id: next('bu'), shopId: shop.id, name, serviceId: svcByKey[key].id, quantity: qty, priceCents: price, validDays, expiry: 'expire'});

  // ------------------------------------------------------------ customers
  const rC = R('customers');
  const nCustomers = clientCount(slug, o.window);
  const usedNames = new Set();
  const lowName = (s) => s.toLowerCase();
  const accountHolders = [];
  for (let i = 0; i < nCustomers; i++) {
    let first; let last; let key;
    do { first = pickOf(rC, T.FIRST_NAMES); last = pickOf(rC, T.LAST_NAMES); key = `${first}|${last}`; } while (usedNames.has(key));
    usedNames.add(key);
    const hasAccount = rC() >= 0.12;
    const dependant = hasAccount && accountHolders.length > 20 && rC() < 0.03;
    const existing = rC() < 0.62;
    const c = add('customers', {
      id: next('cu'), shopId: shop.id, firstName: first, lastName: last, email: `${lowName(first)}.${lowName(last)}${i + 1}@example.com`, phone: `555-${code.length}${String(1000 + i).padStart(4, '0')}`,
      hasAccount, isDependant: dependant, guardianId: dependant ? pickOf(rC, accountHolders).id : null,
      createdAt: existing ? fromMs - rint(rC, 1, 300) * DAY : -1, favoriteMembershipId: weighted(rC, barbers, (b) => (b.rank === 0 ? 1.4 : 1)).id,
      consent: {marketing: rC() < 0.72, sms: rC() < 0.8, email: rC() < 0.9}, preferences: {styleNote: pickOf(rC, ['short and tidy', 'natural top', 'sharp lines', 'low maintenance', 'classic side part']), usualMin: rint(rC, 9, 17) * 60},
    });
    if (hasAccount && !dependant) accountHolders.push(c);
  }
  for (const c of ds.customers) if (!c.hasAccount && rC() < 0.1) c.phone = pickOf(rC, accountHolders).phone;
  const noteAuthors = barbers;
  for (const c of ds.customers) if (rC() < 0.25) add('customerNotes', {id: next('cn'), customerId: c.id, authorMembershipId: pickOf(rC, noteAuthors).id, text: pickOf(rC, T.NOTE_TEXT), visibility: pickOf(rC, ['author', 'team', 'owner_only']), createdAt: nowMs - rint(rC, 1, 200) * DAY});
  for (const c of ds.customers) if (rC() < 0.02) add('priceAgreements', {id: next('ag'), customerId: c.id, serviceId: rC() < 0.5 ? null : pickOf(rC, svcAll).id, kind: 'percent', value: pickOf(rC, [1000, 1500, 2000]), reason: 'regular client'});

  // ------------------------------------------------------------ club (before any appointment: coverage reads it)
  const rK = R('club');
  const planRows = spec.club.map(([name, price, covers], pi) => add('clubPlans', {id: next('pl'), shopId: shop.id, name, priceCents: price, covers: covers.map(([k, qty]) => ({serviceId: svcByKey[k].id, quantity: qty})), days: null, minIntervalDays: 0, active: true, weight: pi === 0 ? 7 : 3}));
  for (const p of planRows) for (const c of p.covers) { const s = svcAll.find((x) => x.id === c.serviceId); s.clubCovered = true; }
  const shuffled = [...accountHolders.filter((c) => !c.isDependant)].sort(() => 0).map((c) => [rK(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const nClub = Math.round((spec.clubShareBps / 10000) * nCustomers);
  const SCEN = [['healthy', 66], ['paused', 4], ['cancel_at_period_end', 4], ['withdrawn', 8], ['past_due', 5], ['suspended', 4], ['closed', 5]];
  for (const c of shuffled.slice(0, nClub)) {
    const plan = weighted(rK, planRows, (p) => p.weight);
    const scen = weighted(rK, SCEN, (s) => s[1])[0];
    const nth = rint(rK, 1, 8);
    let t0 = null;
    let startedAt;
    if (scen === 'past_due') t0 = nowMs - rint(rK, 1, 9) * DAY - rint(rK, 0, 20) * H;
    if (scen === 'suspended') t0 = nowMs - rint(rK, 11, 28) * DAY - rint(rK, 0, 20) * H;
    if (scen === 'closed') t0 = nowMs - rint(rK, 32, 70) * DAY - rint(rK, 0, 20) * H;
    startedAt = t0 !== null ? t0 - nth * 30 * DAY : nowMs - rint(rK, 20, 420) * DAY;
    const history = [{status: 'active', at: startedAt}];
    const charges = [];
    const charge = (dueAt, status, attempts, paidAt) => charges.push({dueAt, status, attempts, paidAt});
    if (t0 !== null) {
      for (let k = nth; k >= 1; k--) charge(t0 - k * 30 * DAY, 'paid', [{at: t0 - k * 30 * DAY, ok: true}], t0 - k * 30 * DAY);
      const attempts = [];
      for (let at = t0; at <= nowMs && at < t0 + m.DUNNING.suspendDays * DAY; at += m.DUNNING.retryDays * DAY) attempts.push({at, ok: false});
      charge(t0, 'failed', attempts, null);
      history.push({status: 'past_due', at: t0});
      if (scen !== 'past_due') history.push({status: 'suspended', at: t0 + m.DUNNING.suspendDays * DAY});
      if (scen === 'closed') history.push({status: 'closed', at: t0 + m.DUNNING.closeDays * DAY});
    } else {
      let stop = nowMs;
      if (scen === 'paused') { stop = Math.max(startedAt + 3 * DAY, nowMs - rint(rK, 5, 60) * DAY); if (stop < nowMs) history.push({status: 'paused', at: stop}); else stop = nowMs; }
      if (scen === 'cancel_at_period_end') { const at = Math.max(startedAt + DAY, nowMs - rint(rK, 2, 25) * DAY); if (at < nowMs) history.push({status: 'cancel_at_period_end', at}); }
      if (scen === 'withdrawn') { stop = Math.max(startedAt + 35 * DAY, nowMs - rint(rK, 3, 150) * DAY); if (stop < nowMs) history.push({status: 'withdrawn', at: stop}); else stop = nowMs; }
      for (let due = startedAt; due <= Math.min(stop, nowMs); due += 30 * DAY) {
        if (rK() < 0.03 && due + 3 * DAY < stop && scen === 'healthy') {
          charge(due, 'recovered', [{at: due, ok: false}, {at: due + 3 * DAY, ok: true}], due + 3 * DAY);
          history.push({status: 'past_due', at: due}, {status: 'active', at: due + 3 * DAY});
        } else charge(due, 'paid', [{at: due, ok: true}], due);
      }
    }
    history.sort((a, b) => a.at - b.at);
    const status = history[history.length - 1].status;
    const cm = add('clubMemberships', {id: next('cm'), planId: plan.id, customerId: c.id, status, priceCentsSnapshot: plan.priceCents, startedAt, nextChargeAt: status === 'active' || status === 'cancel_at_period_end' ? startedAt + Math.ceil((nowMs - startedAt + 1) / (30 * DAY)) * 30 * DAY : null, history, pastDueSince: status === 'past_due' || status === 'suspended' ? t0 : null});
    for (const ch of charges) add('clubCharges', {id: next('cc'), membershipId: cm.id, dueAt: ch.dueAt, amountCents: plan.priceCents, status: ch.status, attempts: ch.attempts, paidAt: ch.paidAt});
  }

  // ------------------------------------------------------------ bundles balances (bought before the window, consumed as visits book)
  for (const bu of ds.bundles) {
    for (const c of shuffled.slice(nClub, nClub + Math.round(nCustomers * 0.08))) {
      const purchasedAt = fromMs - rint(rK, 0, 60) * DAY;
      add('bundleBalances', {id: next('bb'), bundleId: bu.id, customerId: c.id, remaining: bu.quantity, purchasedAt, expiresAt: purchasedAt + bu.validDays * DAY, pricePaidCents: bu.priceCents});
    }
  }

  // ------------------------------------------------------------ occupancy and the booking engine
  const occ = new Map();
  const isFree = (res, day, s, e) => { const l = occ.get(`${res}|${day}`); if (!l) return true; for (const [a, b] of l) if (s < b && a < e) return false; return true; };
  const take = (res, day, s, e) => { const k = `${res}|${day}`; const l = occ.get(k); if (l) l.push([s, e]); else occ.set(k, [[s, e]]); };
  const custDay = new Set();
  const noShows = new Map();
  const reserved = new Map();
  const clubOf = new Map();
  const cancelledSlots = [];
  const rB = R('booking');
  const rF = R('fate');
  const rP = R('payment');
  const memById = new Map(ds.memberships.map((x) => [x.id, x]));
  const custById = new Map(ds.customers.map((x) => [x.id, x]));
  const svcById = new Map(svcAll.map((x) => [x.id, x]));
  const noShowRate = B.noShowBps / 10000;
  const cancelRate = B.cancelBps / 10000;
  const hourW = (t) => { const h = t / 60; let w = h < 11 ? 0.8 : 1; if (h >= 12 && h < 14) w *= 0.55; if (h >= B.peak[0] && h < B.peak[1]) w *= 1.9; return w; };
  const WD_W = {0: 0.7, 1: 0.6, 2: 0.9, 3: 1, 4: 1.1, 5: 1.25, 6: 1.7};

  function pickDay(day, r) {
    const cands = [];
    for (const off of [0, 1, -1, 2, -2]) {
      const d = m.addDays(day, off);
      if (d >= fromDay && d <= toDay && q.isOpenDay(ds, shop.id, d)) cands.push([d, WD_W[m.weekdayOf(d)] / (1 + Math.abs(off))]);
    }
    return cands.length ? weighted(r, cands, (c) => c[1])[0] : null;
  }
  function findSlot(barberIds, day, dur, needsBasin, prefMin, r) {
    for (const bid of barberIds) {
      const ivs = q.workIntervals(ds, bid, day);
      if (!ivs.length) continue;
      const mem = memById.get(bid);
      const chairs = [mem.chairId, ...chairIds.filter((c) => c !== mem.chairId)];
      const cand = [];
      for (const iv of ivs) {
        for (let t = Math.ceil(iv.startMin / 15) * 15; t + dur <= iv.endMin; t += 15) {
          const s = m.zonedToUtc(tz, day, t);
          const e = s + dur * MIN;
          if (!isFree(bid, day, s, e)) continue;
          const chair = chairs.find((c) => isFree(c, day, s, e));
          if (!chair) continue;
          let basin = null;
          if (needsBasin) { basin = basinIds.find((c) => isFree(c, day, s, e)); if (!basin) continue; }
          cand.push({membershipId: bid, startMin: t, startMs: s, endMs: e, chairId: chair, basinId: basin, w: hourW(t) * (prefMin !== null && Math.abs(t - prefMin) <= 60 ? 2.5 : 1)});
        }
      }
      if (cand.length) return weighted(r, cand, (c) => c.w);
    }
    return null;
  }
  const noShowCount = (cid, ms, days) => (noShows.get(cid) || []).filter((s) => s < ms && s >= ms - days * DAY).length;
  const REFUND_REASONS = ['courtesy', 'unhappy with the cut', 'duplicate charge', 'service not done'];
  const REVIEW_DIST = [[5, 58], [4, 25], [3, 9], [2, 4], [1, 4]];
  const PAY_DIST = [['cash', 25], ['card', 50], ['instant', 10], ['split', 15]];

  /** Creates one appointment with its items, history, fee, payment, review and reminders. Returns it. */
  function make(sp) {
    const c = sp.customer;
    const startMs = sp.startMs;
    const durationMin = sp.durationMin;
    const endMs = startMs + durationMin * MIN;
    const dayKey = dayOf(startMs);
    const past = startMs < nowMs;
    let origin = sp.origin;
    const aId = next('ap');
    // fate
    const f = rF();
    let status;
    let noShowKind = null;
    if (sp.forceStatus) status = sp.forceStatus;
    else if (sp.normalOnly) status = past ? (endMs <= nowMs ? 'done' : nowMs - startMs >= 9 * MIN ? 'in_service' : 'confirmed') : 'confirmed';
    else if (past) {
      const gaveUp = origin === 'walk_in';
      const nsAt = startMs + 15 * MIN;
      if (nsAt <= nowMs && f < noShowRate * (gaveUp ? 0.3 : 1)) { status = 'no_show'; noShowKind = gaveUp ? 'gave_up_waiting' : 'absent'; }
      else if (!gaveUp && f > 1 - cancelRate) status = 'cancelled';
      else status = endMs <= nowMs ? 'done' : nowMs - startMs >= 9 * MIN ? 'in_service' : 'confirmed';
    } else status = f > 1 - cancelRate * 0.6 ? 'cancelled' : 'confirmed';
    const consumes = status !== 'cancelled' && status !== 'no_show';
    // booking time
    let bookedAt;
    if (sp.bookedAt !== undefined) bookedAt = sp.bookedAt;
    else if (origin === 'walk_in') bookedAt = startMs - rint(rB, 0, 20) * MIN;
    else {
      const u = rB();
      const lead = u < 0.4 ? rint(rB, 30, 36 * 60) * MIN : u < 0.8 ? rint(rB, 2, 10) * DAY : rint(rB, 10, 30) * DAY;
      bookedAt = Math.min(startMs - lead, nowMs - 5 * MIN);
      bookedAt = Math.max(bookedAt, c ? c.createdAt : 0);
      bookedAt = Math.min(bookedAt, startMs - 10 * MIN, nowMs - 5 * MIN);
    }
    if (c && c.createdAt > bookedAt) c.createdAt = bookedAt - rint(rB, 1, 3) * DAY;
    const policy = policyAt(bookedAt);
    // items and prices
    const items = [];
    let discountReason = null;
    for (const sid of sp.serviceIds) {
      const sv = svcById.get(sid);
      const period = q.monthKey(tz, startMs);
      let club = null;
      let clubKey = null;
      if (c) {
        const cov = q.clubCoverage(ds, c.id, sid, startMs, 0);
        if (cov) { clubKey = `${cov.membershipId}|${period}|${sid}`; const left = cov.left === Number.MAX_SAFE_INTEGER ? cov.left : cov.left - (reserved.get(clubKey) || 0); if (left > 0) club = {membershipId: cov.membershipId, left}; }
      }
      const price = q.resolvePrice(ds, {serviceId: sid, membershipId: sp.membershipId, customerId: c ? c.id : null, startMs, club});
      const src = price.source === 'barber' ? 'list' : price.source;
      const it = {id: next('it'), appointmentId: aId, serviceId: sid, addonId: null, nameSnapshot: sv.name, priceCentsSnapshot: price.priceCents, durationMinSnapshot: sv.durationMin, source: src, ruleId: price.ruleId};
      if (src === 'club' && consumes) { reserved.set(clubKey, (reserved.get(clubKey) || 0) + 1); clubOf.set(aId, {membershipId: club.membershipId, serviceId: sid, period}); }
      if (src === 'bundle' && consumes) { const bal = ds.bundleBalances.find((b) => b.customerId === c.id && b.remaining > 0 && b.expiresAt > startMs && ds.bundles.find((x) => x.id === b.bundleId).serviceId === sid); bal.remaining -= 1; }
      if (src === 'bundle' && !consumes) { /* booked as covered but cancelled: nothing consumed */ }
      if (src === 'rule' || src === 'agreement') discountReason = price.reason;
      items.push(it);
    }
    if (sp.addon) items.push({id: next('it'), appointmentId: aId, serviceId: null, addonId: sp.addon.id, nameSnapshot: sp.addon.name, priceCentsSnapshot: sp.addon.priceCents, durationMinSnapshot: sp.addon.durationMin, source: 'addon', ruleId: null});
    const total = items.reduce((s, i) => s + i.priceCentsSnapshot, 0);
    if (origin === 'online' && items.some((i) => i.source === 'club')) origin = 'club';
    // deposit
    let depositBps = 0;
    if (origin !== 'walk_in' && origin !== 'counter') depositBps = B.depositBps;
    if (c && origin !== 'walk_in' && noShowCount(c.id, bookedAt, policy.repeatNoShowDays) >= policy.repeatNoShowCount) depositBps = Math.max(depositBps, 5000);
    const depositCents = total > 0 && depositBps > 0 ? q.depositFor(policy, {totalCents: total, requestedCents: m.pct(total, depositBps)}) : 0;
    const a = add('appointments', {
      id: aId, shopId: shop.id, customerId: c ? c.id : null, walkInName: null, membershipId: sp.membershipId, chairId: sp.chairId, basinId: sp.basinId, startMs, endMs, dayKey, status, noShowKind, origin,
      bookedAt, arrivedAt: null, startedAt: null, finishedAt: null, cancelledAt: null, seriesId: sp.seriesId || null, totalCents: total, depositCents, depositStatus: depositCents > 0 ? 'held' : 'none',
      discountReason, policyVersion: policy.version,
    });
    for (const it of items) add('appointmentItems', it);
    let seq = 0;
    const hist = (st, at, by) => add('statusHistory', {id: next('sh'), appointmentId: aId, seq: seq++, status: st, at, by});
    const proposedFirst = status === 'proposed' || (!sp.forceStatus && (origin === 'online' || origin === 'recurrence') && rB() < 0.2);
    let confirmedAt = bookedAt;
    if (proposedFirst) {
      hist('proposed', bookedAt, 'customer');
      confirmedAt = Math.min(bookedAt + rint(rB, 2, 120) * MIN, startMs - 5 * MIN, nowMs - 1);
      confirmedAt = Math.max(confirmedAt, bookedAt);
    }
    const addFee = (kind, outcome, r, decidedAt, noticeSentAt) => add('appointmentFees', {id: next('fe'), appointmentId: aId, kind, outcome, amountCents: r.feeCents, depositKeptCents: r.depositKeptCents, policyVersion: policy.version, noticeSentAt, decidedAt, disputeUntil: decidedAt + 72 * H, reason: r.reason});
    const depositAfter = (r) => (depositCents === 0 ? 'none' : r.depositKeptCents === 0 ? 'refunded' : r.depositKeptCents === depositCents ? 'kept' : 'partly_kept');
    if (status !== 'cancelled') {
      take(sp.membershipId, dayKey, startMs, endMs);
      take(sp.chairId, dayKey, startMs, endMs);
      if (sp.basinId) take(sp.basinId, dayKey, startMs, endMs);
      if (c) custDay.add(`${c.id}|${dayKey}`);
    }
    if (status === 'proposed') return a;
    if (status === 'cancelled') {
      let at;
      if (rF() < 0.6) at = startMs - policy.freeCancelHours * H - rint(rF, 1, 72) * H;
      else at = startMs - rint(rF, 10, policy.freeCancelHours * 60) * MIN;
      at = Math.min(at, nowMs - MIN, startMs - MIN);
      at = Math.max(at, confirmedAt + 5 * MIN, bookedAt + 5 * MIN);
      if (at > startMs - MIN) at = startMs - MIN;
      if (!proposedFirst) hist('confirmed', bookedAt, 'system');
      else hist('confirmed', confirmedAt, 'customer');
      hist('cancelled', at, 'customer');
      a.cancelledAt = at;
      const noticeSent = rF() < B.noticeBps / 10000;
      const r = q.cancellationFee({policy, totalCents: total, depositCents, startMs, kind: 'cancel', cancelledAtMs: at, priorNoShows: 0, noticeSent});
      if (r.outcome !== 'free') addFee('late_cancel', r.outcome, r, at, noticeSent ? bookedAt + MIN : null);
      a.depositStatus = depositAfter(r);
      if (sp.origin !== 'walk_in' && at <= nowMs) cancelledSlots.push({id: aId, customerId: c ? c.id : null, membershipId: sp.membershipId, startMs, endMs, dayKey, chairId: sp.chairId, basinId: sp.basinId, cancelledAt: at});
      return a;
    }
    if (!proposedFirst) hist('confirmed', bookedAt, origin === 'walk_in' ? 'front_desk' : 'system'); else hist('confirmed', confirmedAt, 'customer');
    if (status === 'confirmed') return a;
    if (status === 'no_show') {
      const nsAt = startMs + 15 * MIN;
      hist('no_show', nsAt, 'front_desk');
      const noticeSent = rF() < B.noticeBps / 10000;
      const prior = c ? noShowCount(c.id, startMs, policy.repeatNoShowDays) : 0;
      const r = q.cancellationFee({policy, totalCents: total, depositCents, startMs, kind: 'no_show', cancelledAtMs: nsAt, priorNoShows: prior, noticeSent});
      addFee('no_show', r.outcome, r, nsAt, noticeSent ? bookedAt + MIN : null);
      a.depositStatus = depositAfter(r);
      if (c) { const l = noShows.get(c.id) || []; l.push(startMs); noShows.set(c.id, l); }
      return a;
    }
    // in service or done
    const correction = status === 'done' && durationMin >= 45 && rF() < 0.01;
    const startedAt = correction ? startMs + 30 * MIN : startMs + Math.min(rint(rF, 0, 8), Math.floor(durationMin / 4)) * MIN;
    a.arrivedAt = Math.max(bookedAt, startMs - rint(rF, 0, 10) * MIN);
    if (correction) { hist('no_show', startMs + 20 * MIN, 'front_desk'); hist('confirmed', startMs + 25 * MIN, 'front_desk'); }
    a.startedAt = startedAt;
    hist('in_service', startedAt, 'barber');
    if (status === 'in_service') return a;
    a.finishedAt = Math.max(startedAt + 5 * MIN, endMs - rint(rF, 0, 3) * MIN);
    hist('done', a.finishedAt, 'barber');
    payDone(a, c);
    return a;
  }

  const paymentNext = () => next('py');
  /** Payment with split tenders, lines, tip, fees and a possible refund for a done appointment (aId) or a sale. */
  function pay({appointment, saleId, bill, depositApplied, membershipId, paidAt, kind}) {
    const mem = memById.get(membershipId);
    const beneficiary = kind === 'product' ? null : mem.employmentKind === 'chair_renter' ? membershipId : null;
    let tip = 0;
    if (kind !== 'product' && rP() < 0.44) { tip = Math.max(100, round50(m.pct(bill, Math.round(1500 + (rP() + rP() - 1) * 1000)))); if (bill === 0) tip = 500; }
    const amount = bill + tip;
    let method = weighted(rP, PAY_DIST, (x) => x[1])[0];
    let tenders;
    if (method === 'split') {
      if (amount < 400) method = 'card';
      else { const cash = Math.min(amount - 100, Math.max(100, round100(m.pct(amount, rint(rP, 3000, 6000))))); tenders = [{method: 'card', amountCents: amount - cash}, {method: 'cash', amountCents: cash}]; }
    }
    const cardPart = method === 'card' ? amount : tenders ? tenders[0].amountCents : 0;
    let fee = cardPart > 0 ? m.pct(cardPart, 290) + 30 : 0;
    fee = Math.min(fee, amount);
    const settledAt = Math.min(paidAt + (cardPart > 0 ? DAY : 0), Number.MAX_SAFE_INTEGER);
    const payoutAt = settledAt + (cardPart > 0 ? 2 * DAY : 0);
    const id = paymentNext();
    const parts = [];
    if (depositApplied > 0) parts.push(['deposit', beneficiary, depositApplied]);
    if (bill - depositApplied > 0) parts.push([kind === 'product' ? 'product' : 'service', beneficiary, bill - depositApplied]);
    if (tip > 0) parts.push(['tip', membershipId, tip]);
    const fees = parts.length ? m.allocate(fee, parts.map((x) => x[2]), 0) : [];
    let refunded = 0;
    const refunds = [];
    if (bill > 0 && rP() < 0.018) {
      const cents = Math.max(100, Math.min(bill, round100(m.pct(bill, rint(rP, 2500, 10000)))));
      const at = Math.max(settledAt, paidAt) + rint(rP, 1, 48) * H;
      if (at <= nowMs) { refunded = cents; refunds.push({id: next('rf'), paymentId: id, cents, reason: pickOf(rP, REFUND_REASONS), by: owner.id, at}); }
    }
    const status = refunded === 0 ? (settledAt > nowMs ? 'pending' : 'settled') : refunded === bill ? 'refunded' : 'partially_refunded';
    const row = {id, appointmentId: appointment ? appointment.id : null, saleId: saleId || null, method, billCents: bill, tipCents: tip, amountCents: amount, depositAppliedCents: depositApplied, status, providerFeeCents: fee, platformFeeCents: 0, paidAt, settledAt, payoutAt, discrepancyReason: null};
    if (tenders) row.tenders = tenders;
    add('payments', row);
    parts.forEach((p, i) => add('paymentLines', {id: next('pl'), paymentId: id, kind: p[0], membershipId: p[1], amountCents: p[2], providerFeeCents: fees[i], payoutId: null}));
    if (tip > 0) add('tips', {id: next('tp'), paymentId: id, membershipId, cents: tip});
    for (const r of refunds) add('refunds', r);
    return row;
  }

  function payDone(a, c) {
    const paidAt = Math.min(a.finishedAt + rint(rP, 1, 10) * MIN, nowMs);
    const dep = Math.min(a.depositCents, a.totalCents);
    pay({appointment: a, bill: a.totalCents, depositApplied: dep, membershipId: a.membershipId, paidAt, kind: 'service'});
    if (a.depositCents > 0) a.depositStatus = 'applied';
    if (c && rP() < 0.38) {
      const createdAt = a.finishedAt + rint(rP, 1, 48) * H;
      if (createdAt <= nowMs) {
        const rating = weighted(rP, REVIEW_DIST, (x) => x[1])[0];
        add('reviews', {id: next('rv'), appointmentId: a.id, customerId: c.id, membershipId: a.membershipId, rating, comment: rP() < 0.6 ? pickOf(rP, T.REVIEW_TEXT[rating]) : null, createdAt, editableUntil: createdAt + 24 * H, publicName: `${c.firstName} (${m.MONTHS[Number(dayOf(createdAt).slice(5, 7)) - 1]})`, privateNote: rating <= 2 && rP() < 0.5 ? 'Owner follow up needed.' : null});
      }
    }
  }
  function reminders() {
    for (const a of ds.appointments) {
      if (a.status === 'proposed' || a.status === 'cancelled' || a.startMs < nowMs - 90 * DAY || !a.customerId) continue;
      const c = custById.get(a.customerId);
      const chan = c.consent.sms ? 'sms' : 'email';
      const sched = [['24h', a.startMs - 24 * H, chan]];
      if (c.consent.sms) sched.push(['2h', a.startMs - 2 * H, 'push']);
      for (const [kind, at, channel] of sched) {
        const sendAt = Math.max(at, a.bookedAt + MIN);
        if (sendAt >= a.startMs) continue;
        const deliveredAt = sendAt <= nowMs ? sendAt + rint(rP, 1, 5) * MIN : null;
        add('reminders', {id: next('rm'), appointmentId: a.id, kind, channel, sendAt, deliveredAt, response: deliveredAt && rP() < 0.45 ? 'confirmed' : null});
      }
    }
  }

  // ------------------------------------------------------------ visits
  const rV = R('visits');
  const usualSvc = new Map();
  const barberIdsAll = barbers.map((b) => b.id);
  function planServices(c) {
    let main;
    const dependantSvc = spec.slug === 'corner-cuts' && c.isDependant ? svcByKey.kids : null;
    if (dependantSvc) main = dependantSvc;
    else if (usualSvc.has(c.id) && rV() < 0.7) main = usualSvc.get(c.id);
    else main = weighted(rV, svcAll.filter((s) => s.key !== 'kids'), (s) => s.weight);
    usualSvc.set(c.id, main);
    const ids = [main.id];
    if (rV() < 0.08) { const other = weighted(rV, svcAll.filter((s) => s.id !== main.id && s.key !== 'kids' && s.durationMin <= 45 && main.durationMin <= 45), (s) => s.weight); if (other) ids.push(other.id); }
    const addon = rV() < B.addonBps / 10000 ? pickOf(rV, ds.addons) : null;
    return {ids, addon, dur: ids.reduce((s, id) => s + svcById.get(id).durationMin, 0) + (addon ? addon.durationMin : 0), needsBasin: ids.some((id) => svcById.get(id).needsBasin)};
  }
  function bookVisit(c, targetDay) {
    const plan = planServices(c);
    let day = pickDay(targetDay, rV);
    for (let attempt = 0; attempt < 4 && day; attempt++) {
      if (!custDay.has(`${c.id}|${day}`)) {
        const fav = c.favoriteMembershipId;
        const order = rV() < 0.62 ? [fav, ...barberIdsAll.filter((b) => b !== fav)] : [...barberIdsAll].map((b) => [rV(), b]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
        const slot = findSlot(order, day, plan.dur, plan.needsBasin, rV() < 0.5 ? c.preferences.usualMin : null, rV);
        if (slot) {
          const origin = slot.startMs < nowMs && rV() < B.walkInBps / 10000 ? 'walk_in' : rV() < 0.08 ? 'counter' : 'online';
          return make({customer: c, membershipId: slot.membershipId, startMs: slot.startMs, durationMin: plan.dur, serviceIds: plan.ids, addon: plan.addon, origin, chairId: slot.chairId, basinId: slot.basinId});
        }
      }
      day = pickDay(m.addDays(targetDay, attempt + 1), rV);
    }
    return null;
  }
  const lognorm = (mean) => Math.min(Math.max(mean * Math.exp(gauss(rV) * 0.35 - 0.06), mean * 0.45), mean * 2.8);

  // recurrence first: standing appointments have priority on the calendar
  const rSe = R('series');
  const seriesCustomers = new Set();
  const nSeries = Math.round((spec.recurrenceShareBps / 10000) * nCustomers);
  const FREQ = [['weekly', 20], ['biweekly', 40], ['every_3_weeks', 15], ['monthly_by_weekday', 25]];
  const nextOcc = (day, freq) => {
    if (freq === 'weekly') return m.addDays(day, 7);
    if (freq === 'biweekly') return m.addDays(day, 14);
    if (freq === 'every_3_weeks') return m.addDays(day, 21);
    const nth = Math.ceil(Number(day.slice(8, 10)) / 7);
    const first = addMonths(`${day.slice(0, 7)}-01`, 1);
    let d = first;
    while (m.weekdayOf(d) !== m.weekdayOf(day)) d = m.addDays(d, 1);
    return m.addDays(d, (nth - 1) * 7);
  };
  for (const c of accountHolders.filter((x) => !x.isDependant).slice(0, nSeries * 2).sort(() => 0).map((x) => [rSe(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, nSeries)) {
    seriesCustomers.add(c.id);
    if (c.createdAt < 0) c.createdAt = fromMs - rint(rSe, 1, 120) * DAY;
    const plan = planServices(c);
    plan.addon = null;
    plan.dur = plan.ids.reduce((sum, id) => sum + svcById.get(id).durationMin, 0);
    const bid = c.favoriteMembershipId;
    const wds = openDays.filter((wd) => (ds.workScheduleSlots.some((s) => s.membershipId === bid && s.weekday === wd)));
    const weekday = pickOf(rSe, wds);
    const ivs = spec.hours[weekday];
    const iv = pickOf(rSe, ivs);
    const maxStart = Math.floor((iv.endMin - plan.dur) / 15) * 15;
    const localStartMin = Math.ceil(iv.startMin / 15) * 15 + 15 * rint(rSe, 0, Math.max(0, Math.floor((maxStart - Math.ceil(iv.startMin / 15) * 15) / 15)));
    const frequency = weighted(rSe, FREQ, (x) => x[1])[0];
    const startRaw = m.addDays(fromDay, rint(rSe, -30, Math.floor(m.daysBetween(fromDay, nowDay) * 0.6)));
    let first = startRaw;
    while (m.weekdayOf(first) !== weekday) first = m.addDays(first, 1);
    const st = rSe();
    const state = st < 0.08 ? 'paused' : st < 0.15 ? 'ended' : 'active';
    const endDay = state === 'ended' ? m.addDays(nowDay, -rint(rSe, 10, 60)) : null;
    const pausedDay = state === 'paused' ? m.addDays(nowDay, -rint(rSe, 10, 60)) : null;
    const s = add('series', {id: next('se'), shopId: shop.id, customerId: c.id, membershipId: bid, serviceIds: plan.ids, weekday, localStartMin, frequency, state, startDay: first, endDay, pausedDay, materializedThrough: null, createdAt: m.startOfLocalDay(tz, first) - 3 * DAY});
    let d = first;
    let futureCount = 0;
    let last = null;
    while (d <= toDay) {
      if (endDay && d > endDay) break;
      if (pausedDay && d > pausedDay) break;
      const startMs = m.zonedToUtc(tz, d, localStartMin);
      if (startMs >= nowMs) { futureCount += 1; if (futureCount > 8 || startMs > nowMs + 90 * DAY) break; }
      if (d >= fromDay) {
        const endMs = startMs + plan.dur * MIN;
        const mem = memById.get(bid);
        const reason = holidaySet.has(d) ? 'holiday' : !q.workIntervals(ds, bid, d).some((iv2) => localStartMin >= iv2.startMin && localStartMin + plan.dur <= iv2.endMin) ? 'time_off' : !isFree(bid, d, startMs, endMs) || !isFree(mem.chairId, d, startMs, endMs) ? 'busy' : null;
        if (reason) {
          const future = startMs >= nowMs;
          add('exceptions', {id: next('ex'), seriesId: s.id, dayKey: d, kind: future ? 'proposed' : 'skipped', proposalExpiresAt: future ? nowMs + 48 * H : null, appointmentId: null, reason});
          if (future) s.state = state === 'active' ? 'in_conflict' : state;
        } else {
          const farAhead = startMs - nowMs > 21 * DAY;
          const a = make({customer: c, membershipId: bid, startMs, durationMin: plan.dur, serviceIds: plan.ids, addon: null, origin: 'recurrence', seriesId: s.id, chairId: mem.chairId, basinId: null, forceStatus: farAhead && rSe() < 0.5 ? 'proposed' : undefined});
          last = d;
          if (a.status === 'proposed') add('exceptions', {id: next('ex'), seriesId: s.id, dayKey: d, kind: 'proposed', proposalExpiresAt: nowMs + 48 * H, appointmentId: a.id, reason: 'unconfirmed'});
        }
      }
      d = nextOcc(d, frequency);
    }
    s.materializedThrough = last;
  }

  // regular visits, client by client, in time order
  for (const c of ds.customers) {
    if (seriesCustomers.has(c.id)) continue;
    const mean = lognorm(B.intervalDays * RATE_SCALE);
    let day;
    if (c.createdAt < 0) {
      day = m.addDays(fromDay, rint(rV, 0, Math.max(1, m.daysBetween(fromDay, nowDay) - 10)));
      c.createdAt = m.startOfLocalDay(tz, day) - rint(rV, 4, 8) * DAY;
    } else day = m.addDays(fromDay, rint(rV, 0, Math.ceil(mean)));
    let future = 0;
    while (day <= toDay) {
      if (day > nowDay) {
        const lead = m.daysBetween(nowDay, day);
        if (future >= 3 || lead > 90 || rV() > (lead <= 14 ? 0.7 : lead <= 45 ? 0.4 : 0.15)) break;
      }
      const a = bookVisit(c, day);
      if (a && a.startMs >= nowMs) future += 1;
      day = m.addDays(day, Math.max(3, Math.round(lognorm(mean))));
    }
  }
  for (const c of ds.customers) if (c.createdAt < 0) c.createdAt = fromMs - 30 * DAY;
  for (const c of ds.customers) if (c.createdAt > nowMs) c.createdAt = nowMs - DAY;

  // ------------------------------------------------------------ waitlist
  const rW = R('waitlist');
  const waitPolicy = ds.cancellationPolicies[ds.cancellationPolicies.length - 1];
  cancelledSlots.sort((a, b) => a.cancelledAt - b.cancelledAt || (a.id < b.id ? -1 : 1));
  const queueable = ds.customers.filter((c) => c.hasAccount && !seriesCustomers.has(c.id));
  for (const slot of cancelledSlots) {
    if (rW() > 0.45) continue;
    const lengthMin = (slot.endMs - slot.startMs) / MIN;
    const stillFree = isFree(slot.membershipId, slot.dayKey, slot.startMs, slot.endMs) && isFree(slot.chairId, slot.dayKey, slot.startMs, slot.endMs) && (!slot.basinId || isFree(slot.basinId, slot.dayKey, slot.startMs, slot.endMs));
    if (!stillFree || slot.startMs - slot.cancelledAt < 2 * H) continue;
    const n = rint(rW, 1, 3);
    for (let i = 0; i < n; i++) {
      const c = pickOf(rW, queueable);
      if (c.id === slot.customerId || custDay.has(`${c.id}|${slot.dayKey}`)) continue;
      const fits = svcAll.filter((s) => s.durationMin <= lengthMin && (!s.needsBasin || slot.basinId));
      if (!fits.length) continue;
      const usual = usualSvc.get(c.id);
      const svc = usual && usual.durationMin <= lengthMin && (!usual.needsBasin || slot.basinId) ? usual : pickOf(rW, fits);
      const createdAt = Math.max(c.createdAt, slot.cancelledAt - rint(rW, 60, 5 * 24 * 60) * MIN);
      if (createdAt > slot.cancelledAt - 10 * MIN) continue;
      add('waitlistEntries', {id: next('wl'), customerId: c.id, serviceIds: [svc.id], fromDay: m.addDays(slot.dayKey, -rint(rW, 0, 2)), toDay: m.addDays(slot.dayKey, rint(rW, 1, 3)), membershipId: rW() < 0.7 ? null : slot.membershipId, status: 'waiting', createdAt, appointmentId: null});
    }
    const skip = [];
    let t = slot.cancelledAt + rint(rW, 1, 20) * MIN;
    for (let k = 0; k < 3; k++) {
      if (t > slot.startMs - 10 * MIN || t > nowMs - 40 * MIN) break;
      const queue = q.matchWaitlist(ds, {membershipId: slot.membershipId, startMs: slot.startMs, endMs: slot.endMs, sourceAppointmentId: slot.id, sourceCustomerId: slot.customerId, origin: 'cancellation', asOfMs: t, skipEntryIds: skip});
      if (!queue.length) break;
      const entry = queue[0];
      const offer = q.buildOffer(ds, {membershipId: slot.membershipId, startMs: slot.startMs, endMs: slot.endMs, sourceAppointmentId: slot.id, origin: 'cancellation', asOfMs: t}, entry.id, waitPolicy);
      const u = rW();
      offer.id = next('wo');
      if (u < 0.45) { offer.result = 'accepted'; offer.respondedAt = t + rint(rW, 1, offer.windowMin - 1) * MIN; }
      else if (u < 0.65) { offer.result = 'declined'; offer.respondedAt = t + rint(rW, 1, offer.windowMin - 1) * MIN; }
      else offer.result = 'expired';
      add('waitlistOffers', offer);
      skip.push(entry.id);
      if (offer.result === 'accepted') {
        const cust = custById.get(entry.customerId);
        const dur = entry.serviceIds.reduce((s, id) => s + svcById.get(id).durationMin, 0);
        entry.status = 'booked';
        const a = make({customer: cust, membershipId: slot.membershipId, startMs: slot.startMs, durationMin: dur, serviceIds: entry.serviceIds, addon: null, origin: 'waitlist', chairId: slot.chairId, basinId: slot.basinId, bookedAt: offer.respondedAt, normalOnly: true});
        entry.appointmentId = a.id;
        break;
      }
      t = (offer.result === 'expired' ? offer.expiresAt : offer.respondedAt) + rint(rW, 0, 3) * MIN;
    }
  }
  for (const e of ds.waitlistEntries) {
    if (e.status !== 'booked') continue;
    const a = ds.appointments.find((x) => x.id === e.appointmentId);
    for (const o of ds.waitlistEntries) if (o !== e && o.customerId === e.customerId && o.createdAt < a.bookedAt && (o.status === 'waiting' || o.status === 'offered')) o.status = 'left';
  }
  for (const e of ds.waitlistEntries) if (e.status === 'waiting' && e.toDay < nowDay) e.status = 'expired';

  // club usage is consumed at done only
  for (const a of ds.appointments) {
    const cu = clubOf.get(a.id);
    if (cu && a.status === 'done') add('clubUsage', {id: next('usg'), membershipId: cu.membershipId, appointmentId: a.id, serviceId: cu.serviceId, period: cu.period, at: a.finishedAt});
  }
  reminders();

  // ------------------------------------------------------------ products, stock, sales
  const rPr = R('products');
  const mult = slug === 'gilded-chair' ? 1.3 : slug === 'beard-blade-lab' ? 1.1 : 1;
  T.PRODUCTS.forEach(([name, price, cost, internal], i) => add('products', {id: next('pd'), shopId: shop.id, name, sku: `${code.toUpperCase()}-${100 + i}`, priceCents: round100(price * mult), costCents: 0, stock: 0, minStock: internal ? 3 : 4, internalUse: internal}));
  const sellable = ds.products.filter((p) => !p.internalUse);
  const doneByBD = new Map();
  for (const a of ds.appointments) if (a.status === 'done') { const k = `${a.membershipId}|${a.dayKey}`; (doneByBD.get(k) || doneByBD.set(k, []).get(k)).push(a); }
  const events = [];
  for (const dk of m.dayRange(fromDay, nowDay)) {
    for (const b of barbers) {
      const ivs = q.workIntervals(ds, b.id, dk);
      if (!ivs.length) continue;
      const rate = spec.productsPerBarberDayX100 / 100;
      let n = Math.floor(rate) + (rPr() < rate - Math.floor(rate) ? 1 : 0);
      if (n === 0 && rate >= 1 && rPr() < 0.2) n = 1;
      for (let i = 0; i < n; i++) {
        const dn = doneByBD.get(`${b.id}|${dk}`) || [];
        const att = dn.length && rPr() < 0.65 ? pickOf(rPr, dn) : null;
        const at = att ? att.finishedAt + 2 * MIN : m.zonedToUtc(tz, dk, pickOf(rPr, ivs).startMin + rint(rPr, 0, 60));
        if (at > nowMs) continue;
        const lines = [{p: pickOf(rPr, sellable), qty: rPr() < 0.85 ? 1 : 2}];
        if (rPr() < 0.2) lines.push({p: pickOf(rPr, sellable), qty: 1});
        events.push({at, kind: 'sale', b, att, lines});
      }
    }
    if (m.weekdayOf(dk) === 1) for (const p of ds.products.filter((x) => x.internalUse)) events.push({at: m.zonedToUtc(tz, dk, 9 * 60), kind: 'internal_use', p, qty: rint(rPr, 1, 3)});
    if (dk.endsWith('-01')) for (const p of ds.products) if (rPr() < 0.4) events.push({at: m.zonedToUtc(tz, dk, 20 * 60), kind: 'count_adjust', p, qty: rPr() < 0.7 ? -1 : 1});
  }
  for (let i = 0; i < 4; i++) events.push({at: m.zonedToUtc(tz, pickOf(rPr, m.dayRange(fromDay, nowDay)), 12 * 60), kind: pickOf(rPr, ['loss', 'breakage']), p: pickOf(rPr, sellable), qty: 1});
  events.sort((a, b) => a.at - b.at);
  const state = new Map(ds.products.map((p) => [p.id, {stock: 0, avg: 0, pending: null}]));
  let mseq = 0;
  const move = (p, kind, qty, at, extra = {}) => {
    const st = state.get(p.id);
    if (kind === 'entry') st.avg = st.stock + qty > 0 ? m.roundDiv(st.stock * st.avg + qty * extra.unit, st.stock + qty) : extra.unit;
    st.stock += qty;
    add('stockMovements', {id: next('sm'), productId: p.id, seq: mseq++, kind, qty, at, unitCostCents: kind === 'entry' ? extra.unit : st.avg, stockAfter: st.stock, avgCostAfterCents: st.avg, reason: extra.reason || null, refId: extra.refId || null});
    if (st.stock <= p.minStock && !st.pending && kind !== 'entry') st.pending = at + rint(rPr, 1, 2) * DAY;
  };
  for (const p of ds.products) move(p, 'entry', 24, fromMs - 12 * H, {unit: m.roundDiv(T.PRODUCTS[ds.products.indexOf(p)][2] * rint(rPr, 97, 103), 100)});
  const restock = (upTo) => { for (const p of ds.products) { const st = state.get(p.id); if (st.pending && st.pending <= upTo) { move(p, 'entry', 18, st.pending, {unit: m.roundDiv(T.PRODUCTS[ds.products.indexOf(p)][2] * rint(rPr, 96, 106), 100)}); st.pending = null; } } };
  for (const ev of events) {
    restock(ev.at);
    if (ev.kind === 'sale') {
      const got = [];
      for (const l of ev.lines) { const st = state.get(l.p.id); const qty = Math.min(l.qty, st.stock); if (qty > 0 && !got.some((g) => g.p === l.p)) got.push({p: l.p, qty}); }
      if (!got.length) continue;
      const customerId = ev.att ? ev.att.customerId : null;
      const sale = add('sales', {id: next('sa'), shopId: shop.id, customerId, membershipId: ev.b.id, appointmentId: ev.att ? ev.att.id : null, at: ev.at, totalCents: got.reduce((s, g) => s + g.qty * g.p.priceCents, 0)});
      for (const g of got) { const line = add('saleLines', {id: next('sl'), saleId: sale.id, productId: g.p.id, qty: g.qty, unitCentsSnapshot: g.p.priceCents}); move(g.p, 'sale', -g.qty, ev.at, {refId: line.id}); }
      pay({appointment: null, saleId: sale.id, bill: sale.totalCents, depositApplied: 0, membershipId: ev.b.id, paidAt: ev.at + MIN, kind: 'product'});
    } else {
      const st = state.get(ev.p.id);
      const qty = ev.kind === 'count_adjust' ? (ev.qty < 0 ? -Math.min(1, st.stock) : 1) : -Math.min(ev.qty, st.stock);
      if (qty === 0) continue;
      move(ev.p, ev.kind, qty, ev.at, {reason: ev.kind === 'count_adjust' ? 'count difference' : ev.kind === 'loss' ? 'lost on the floor' : ev.kind === 'breakage' ? 'dropped and broken' : 'used in the shop'});
    }
  }
  restock(nowMs);
  for (const p of ds.products) { const st = state.get(p.id); p.stock = st.stock; p.costCents = st.avg; }

  // ------------------------------------------------------------ payouts
  const payById = new Map(ds.payments.map((p) => [p.id, p]));
  const groups = new Map();
  for (const l of ds.paymentLines) {
    const p = payById.get(l.paymentId);
    const key = `${dayOf(p.payoutAt)}|${l.membershipId || ''}`;
    (groups.get(key) || groups.set(key, []).get(key)).push(l);
  }
  for (const key of [...groups.keys()].sort()) {
    const [day, mid] = key.split('|');
    const ls = groups.get(key);
    const gross = ls.reduce((s, l) => s + l.amountCents, 0);
    const fee = ls.reduce((s, l) => s + l.providerFeeCents, 0);
    const po = add('payouts', {id: next('po'), shopId: shop.id, membershipId: mid || null, payoutDay: day, grossCents: gross, providerFeeCents: fee, platformFeeCents: 0, netCents: gross - fee, lineCount: ls.length, status: day <= nowDay ? 'paid' : 'scheduled'});
    for (const l of ls) l.payoutId = po.id;
  }

  // ------------------------------------------------------------ commission estimate (not a ledger)
  const rates = new Map(ds.commissionRules.map((r) => [r.membershipId, r.percentBps]));
  const refundsBy = new Map();
  for (const r of ds.refunds) refundsBy.set(r.paymentId, (refundsBy.get(r.paymentId) || 0) + r.cents);
  const payByAppt = new Map(ds.payments.filter((p) => p.appointmentId).map((p) => [p.appointmentId, p]));
  const periods = new Map();
  for (let mo = `${fromDay.slice(0, 7)}-01`; mo <= nowDay; mo = addMonths(mo, 1)) {
    const endDay = m.addDays(addMonths(mo, 1), -1);
    const closedAt = m.endOfLocalDay(tz, endDay) + 5 * DAY;
    periods.set(mo.slice(0, 7), add('commissionPeriods', {id: next('cpd'), shopId: shop.id, label: mo.slice(0, 7), startDay: mo, endDay, status: closedAt <= nowMs ? 'closed' : 'preview', closedAt: closedAt <= nowMs ? closedAt : null, estimate: true, frozen: null}));
  }
  for (const a of ds.appointments) {
    const p = payByAppt.get(a.id);
    if (!p) continue;
    const refunded = Math.min(refundsBy.get(p.id) || 0, a.totalCents);
    const rate = rates.get(a.membershipId);
    add('commissionLines', {id: next('cl'), periodId: periods.get(a.dayKey.slice(0, 7)).id, appointmentId: a.id, membershipId: a.membershipId, baseCents: a.totalCents, refundedCents: refunded, rateBps: rate, commissionCents: m.pct(a.totalCents - refunded, rate), estimate: true});
  }
  for (const pe of periods.values()) {
    if (pe.status !== 'closed') continue;
    const ls = ds.commissionLines.filter((l) => l.periodId === pe.id);
    pe.frozen = {lineCount: ls.length, baseCents: ls.reduce((s, l) => s + l.baseCents - l.refundedCents, 0), commissionCents: ls.reduce((s, l) => s + l.commissionCents, 0)};
  }

  // ------------------------------------------------------------ platform subscription and dunning
  const plan = m.PLANS[spec.plan];
  const extraSeats = Math.max(0, barbers.length - plan.barbers);
  const sub = add('subscriptions', {id: next('su'), shopId: shop.id, plan: spec.plan, priceCents: plan.priceCents, extraSeats, status: 'active', pastDueSince: null, currentPeriodStart: `${nowDay.slice(0, 7)}-01`});
  for (let mo = `${fromDay.slice(0, 7)}-01`; mo <= toDay; mo = addMonths(mo, 1)) {
    const dueAt = m.zonedToUtc(tz, `${mo.slice(0, 7)}-09`, 9 * 60);
    const amountCents = plan.priceCents + extraSeats * m.EXTRA_SEAT_CENTS;
    const inv = {id: next('iv'), subscriptionId: sub.id, periodStart: mo, dueAt, amountCents, status: 'open', attempts: [], paidAt: null};
    const current = mo.slice(0, 7) === nowDay.slice(0, 7);
    if (dueAt <= nowMs) {
      if (current && slug === 'neon-fade') {
        for (let at = dueAt; at <= nowMs && at < dueAt + m.SUBSCRIPTION_DUNNING.suspendDays * DAY; at += m.SUBSCRIPTION_DUNNING.retryDays * DAY) inv.attempts.push({at, ok: false});
        inv.status = 'failed';
        sub.status = 'past_due';
        sub.pastDueSince = inv.attempts[0].at;
      } else if (slug === 'beard-blade-lab' && mo.slice(0, 7) === m.addDays(nowDay, -90).slice(0, 7)) {
        inv.attempts = [{at: dueAt, ok: false}, {at: dueAt + 3 * DAY, ok: false}, {at: dueAt + 6 * DAY, ok: true}];
        inv.status = 'paid';
        inv.paidAt = dueAt + 6 * DAY;
      } else { inv.attempts = [{at: dueAt, ok: true}]; inv.status = 'paid'; inv.paidAt = dueAt; }
    }
    add('subscriptionInvoices', inv);
  }

  // ------------------------------------------------------------ notifications (last 90 days, bounded)
  const apptById = new Map(ds.appointments.map((a) => [a.id, a]));
  const notes = [];
  for (const r of ds.reminders) if (r.deliveredAt && r.deliveredAt > nowMs - 90 * DAY) notes.push({kind: 'reminder', refId: r.appointmentId, customerId: apptById.get(r.appointmentId).customerId, at: r.deliveredAt, deliveredAt: r.deliveredAt});
  for (const o of ds.waitlistOffers) if (o.offeredAt > nowMs - 90 * DAY) notes.push({kind: 'waitlist_offer', refId: o.id, customerId: ds.waitlistEntries.find((e) => e.id === o.entryId).customerId, at: o.offeredAt, deliveredAt: o.offeredAt});
  for (const f of ds.appointmentFees) if (f.decidedAt > nowMs - 90 * DAY && f.outcome === 'fee') notes.push({kind: 'fee_charged', refId: f.id, customerId: apptById.get(f.appointmentId).customerId, at: f.decidedAt, deliveredAt: f.decidedAt});
  for (const i of ds.subscriptionInvoices) if (i.status === 'failed') notes.push({kind: 'invoice_failed', refId: i.id, customerId: null, at: i.attempts[0].at, deliveredAt: i.attempts[0].at});
  notes.sort((a, b) => b.at - a.at || (a.refId < b.refId ? -1 : 1));
  for (const n of notes.slice(0, 400)) add('notifications', {id: next('nt'), shopId: shop.id, ...n});

  // ------------------------------------------------------------ campaigns (consent only, one per 7 days per customer)
  const CAMP = [['Win-back note', 'at_risk', 40], ['Loyalty thanks', 'loyal', 38], ['Come back offer', 'lost', 20], ['Welcome note', 'new', 12]];
  for (const [name, segment, ago] of CAMP.sort((a, b) => b[2] - a[2])) {
    const sentAt = nowMs - ago * DAY;
    add('campaigns', {id: next('cg'), shopId: shop.id, name, segment, sentAt, recipientIds: q.campaignAudience(ds, {segment, asOfMs: sentAt})});
  }
  ds.appointments.sort((a, b) => a.startMs - b.startMs || (a.id < b.id ? -1 : 1));
  return ds;
}

/** Lazy world: tenants generate on first `get`, then stay memoised. */
function createWorld(opts = {}) {
  const o = normalize(opts);
  const cache = new Map();
  return {
    order: T.SLUGS, nowMs: o.anchorMs, options: o,
    get(slug) {
      if (!T.bySlug(slug)) throw new Error(`unknown tenant ${slug}`);
      if (!cache.has(slug)) cache.set(slug, generateTenant(slug, o));
      return cache.get(slug);
    },
    loaded: () => [...cache.keys()],
  };
}
function generateAll(opts = {}) {
  const w = createWorld(opts);
  const tenants = {};
  for (const slug of w.order) tenants[slug] = w.get(slug);
  return {tenants, order: [...w.order], nowMs: w.nowMs, options: w.options};
}

module.exports = {ANCHOR_ISO, DEFAULT_SEED, generateTenant, generateAll, createWorld, clientCount, normalize};
