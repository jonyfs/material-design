const test = require('node:test');
const assert = require('node:assert');
const generate = require('../../features/engine/generate');
const queries = require('../../features/engine/queries');
const owner = require('./ownerModel');

const ds = generate.generateTenant('old-mill');
const snapshot = () => JSON.stringify(ds);

test('pulse KPIs are the engine KPIs for the dataset window, in integer cents', () => {
  const before = snapshot();
  const p = owner.pulse(ds, ds.meta.nowMs);
  const k = queries.kpis(ds, {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay});
  assert.deepStrictEqual(p.kpis, k);
  assert.ok(Number.isInteger(p.kpis.revenueCents));
  assert.strictEqual(p.mrr.mrrCents, queries.mrr(ds, ds.meta.nowMs).mrrCents);
  assert.strictEqual(snapshot(), before, 'the dataset must not change');
});

test('CRM segment counts match the engine segments and a segment filter lists only its customers', () => {
  const seg = queries.segments(ds, ds.meta.nowMs);
  const counts = owner.segmentCounts(ds, ds.meta.nowMs);
  for (const key of Object.keys(seg)) assert.strictEqual(counts[key], seg[key].length);
  const rows = owner.segmentRows(ds, 'loyal', ds.meta.nowMs);
  assert.strictEqual(rows.length, seg.loyal.length);
  const ids = new Set(seg.loyal);
  assert.ok(rows.every((r) => ids.has(r.id)));
  const names = rows.map((r) => r.name);
  assert.deepStrictEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
});

test('payouts reconcile: net is gross minus provider and platform fees, all integer cents', () => {
  const r = owner.payoutSummary(ds);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.netCents, r.grossCents - r.providerFeeCents - r.platformFeeCents);
  assert.ok([r.grossCents, r.netCents].every(Number.isInteger));
});

test('commission rows come from the preview and are always marked as an estimate', () => {
  const win = {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay};
  const c = owner.commissionRows(ds, win);
  assert.strictEqual(c.estimate, true);
  assert.strictEqual(c.commissionCents, queries.commissionPreview(ds, win).commissionCents);
  assert.ok(c.lines.length > 0);
});

test('commission by barber: one row per barber with the count and totals, not one row per appointment', () => {
  const win = {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay};
  const c = owner.commissionRows(ds, win);
  const byBarber = owner.commissionByBarber(ds, win);
  const barbers = new Set(c.lines.map((l) => l.membershipId));
  assert.strictEqual(byBarber.rows.length, barbers.size);
  assert.ok(byBarber.rows.length < c.lines.length, 'the default view must not list every appointment');
  assert.strictEqual(byBarber.rows.reduce((a, r) => a + r.count, 0), c.lines.length);
  assert.strictEqual(byBarber.rows.reduce((a, r) => a + r.commissionCents, 0), c.commissionCents);
  assert.strictEqual(byBarber.estimate, true);
});

test('rate labels keep one decimal when the rate is not whole (12.5% is not 13%)', () => {
  assert.strictEqual(owner.rateLabel(5000), '50%');
  assert.strictEqual(owner.rateLabel(1250), '12.5%');
  assert.strictEqual(owner.rateLabel(1000), '10%');
  assert.strictEqual(owner.rateLabel(null), 'mixed rates');
});

test('review summary counts each star rating once and averages them with one decimal', () => {
  const r = owner.reviewSummary(ds);
  assert.strictEqual(r.total, ds.reviews.length);
  assert.strictEqual(r.counts.reduce((a, b) => a + b, 0), ds.reviews.length);
  assert.strictEqual(r.counts.length, 5);
  const sum = ds.reviews.reduce((a, x) => a + x.rating, 0);
  assert.strictEqual(r.average, Math.round((sum / ds.reviews.length) * 10) / 10);
});

test('reviews list is newest first and carries the typed fields the screen shows', () => {
  const rows = owner.reviews(ds);
  assert.strictEqual(rows.length, ds.reviews.length);
  assert.ok(rows.every((r, i) => i === 0 || rows[i - 1].createdAt >= r.createdAt));
  assert.ok(rows.every((r) => typeof r.rating === 'number' && typeof r.publicName === 'string'));
});

test('studio summary lists the team, the active services and the plan without touching the dataset', () => {
  const before = snapshot();
  const s = owner.studioSummary(ds);
  assert.strictEqual(s.team.length, ds.memberships.length);
  assert.strictEqual(s.services.length, ds.services.filter((x) => x.active).length);
  assert.strictEqual(s.plan, ds.shops[0].plan);
  assert.strictEqual(snapshot(), before);
});
