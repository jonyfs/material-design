/**
 * View-models of the owner back office. Pure functions over a dataset: they call the engine's public queries and
 * shape the result for a screen. They never write to the dataset (the queries memoise on it) and return integer
 * cents; money is formatted at render time.
 */
const queries = require('../../features/engine/queries');

const SEGMENTS = ['new', 'loyal', 'at_risk', 'lost', 'high_value'];

const personName = (ds, membership) => {
  const p = ds.people.find((x) => x.id === membership.personId);
  return p ? `${p.firstName} ${p.lastName}` : 'Team member';
};

const customerName = (c) => `${c.firstName} ${c.lastName}`.trim();

function pulse(ds, nowMs) {
  const window = {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay};
  return {
    window,
    kpis: queries.kpis(ds, window),
    mrr: queries.mrr(ds, nowMs),
    pastDue: queries.pastDue(ds, nowMs),
  };
}

function segmentCounts(ds, nowMs) {
  const seg = queries.segments(ds, nowMs);
  const out = {};
  for (const key of SEGMENTS) out[key] = (seg[key] || []).length;
  return out;
}

/** Customers in one segment, sorted by name. Visit counts come from the customer history query. */
function segmentRows(ds, segment, nowMs) {
  const ids = queries.segments(ds, nowMs)[segment] || [];
  const byId = new Map(ds.customers.map((c) => [c.id, c]));
  return ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((c) => {
      const h = queries.customerHistory(ds, c.id);
      return {id: c.id, name: customerName(c), visits: h.doneCount, lastMs: h.lastDoneAt, lifetimeCents: h.lifetimeCents};
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function payoutSummary(ds) {
  return queries.reconcilePayouts(ds);
}

function commissionRows(ds, window) {
  const p = queries.commissionPreview(ds, window);
  const names = new Map(ds.memberships.map((m) => [m.id, personName(ds, m)]));
  return {
    estimate: true,
    baseCents: p.baseCents,
    commissionCents: p.commissionCents,
    lines: p.lines.map((l) => ({...l, barber: names.get(l.membershipId) || 'Team member'})),
  };
}

/** Star counts (index 0 is one star) and the average, rounded to one decimal. No reviews gives an average of 0. */
function reviewSummary(ds) {
  const counts = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const r of ds.reviews) {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    counts[star - 1] += 1;
    sum += star;
  }
  const total = ds.reviews.length;
  return {total, counts, average: total ? Math.round((sum / total) * 10) / 10 : 0};
}

/** Every review, newest first, with the fields the screen reads. */
function reviews(ds) {
  return ds.reviews
    .map((r) => ({
      id: String(r.id), rating: Number(r.rating) || 0, comment: String(r.comment ?? ''), publicName: String(r.publicName ?? 'Client'),
      createdAt: Number(r.createdAt) || 0, privateNote: typeof r.privateNote === 'string' ? r.privateNote : null,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** A rate in basis points as a percentage: 12.5% keeps its decimal, 50% stays whole. */
function rateLabel(bps) {
  if (bps === null || bps === undefined) return 'mixed rates';
  const pct = bps / 100;
  return `${Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(1)}%`;
}

/** Commission per barber for the default view: one row each, with the number of visits and the totals. Still an estimate. */
function commissionByBarber(ds, window) {
  const c = commissionRows(ds, window);
  const by = new Map();
  for (const l of c.lines) {
    const row = by.get(l.membershipId) || {membershipId: l.membershipId, barber: l.barber, count: 0, baseCents: 0, commissionCents: 0, rateBps: l.rateBps};
    row.count += 1;
    row.baseCents += l.baseCents;
    row.commissionCents += l.commissionCents;
    if (row.rateBps !== l.rateBps) row.rateBps = null;
    by.set(l.membershipId, row);
  }
  const rows = [...by.values()].sort((a, b) => b.commissionCents - a.commissionCents || a.barber.localeCompare(b.barber));
  return {estimate: true, rows};
}

function studioSummary(ds) {
  const shop = ds.shops[0];
  return {
    shop,
    plan: shop.plan,
    team: ds.memberships.map((m) => ({id: m.id, name: personName(ds, m), roles: m.roles, status: m.status})),
    services: ds.services.filter((s) => s.active).map((s) => ({id: s.id, name: s.name, durationMin: s.durationMin, priceCents: s.priceCents})),
    clubPlans: ds.clubPlans.map((p) => ({id: p.id, name: p.name, priceCents: p.priceCents})),
    policy: ds.cancellationPolicies[0] || null,
  };
}

module.exports = {SEGMENTS, pulse, segmentCounts, segmentRows, payoutSummary, commissionRows, commissionByBarber, rateLabel, reviewSummary, reviews, studioSummary};
