const test = require('node:test');
const assert = require('node:assert');
const m = require('./model');
const g = require('./generate');
const {TENANTS, bySlug} = require('../../tenants');

const t0 = process.hrtime.bigint();
const cpu0 = process.cpuUsage();
const a = g.generateAll({});
const generationMs = Number(process.hrtime.bigint() - t0) / 1e6;
const cpu = process.cpuUsage(cpu0);
const cpuMs = (cpu.user + cpu.system) / 1000;
const json = JSON.stringify(a.tenants);

test('performance: all six tenants generate inside the budget (report the real time)', () => {
  console.log(`# generateAll default window: ${generationMs.toFixed(0)} ms wall, ${cpuMs.toFixed(0)} ms cpu, ${(json.length / 1e6).toFixed(1)} MB serialised`);
  // CPU time is what the generator costs; wall time also moves with whatever else the machine is doing
  assert.ok(cpuMs < 6000, `took ${cpuMs} ms cpu, the ceiling is 6000 ms (the target is about 2000 ms)`);
});

test('size: the serialised default dataset stays under 40 MB', () => {
  assert.ok(json.length < 40e6, `${json.length} bytes`);
});

test('volumes: six tenants, 25 barbers, 900 clients, about 15 thousand appointments', () => {
  const all = Object.values(a.tenants);
  const count = (f) => all.reduce((s, ds) => s + f(ds), 0);
  assert.strictEqual(all.length, 6);
  assert.strictEqual(count((ds) => ds.memberships.filter((x) => x.roles.includes('barber')).length), 25);
  assert.strictEqual(count((ds) => ds.customers.length), 900);
  const appts = count((ds) => ds.appointments.length);
  console.log(`# appointments ${appts}, payments ${count((ds) => ds.payments.length)}, reviews ${count((ds) => ds.reviews.length)}, notifications ${count((ds) => ds.notifications.length)}`);
  assert.ok(appts > 13000 && appts < 18000, `appointments ${appts}`);
  for (const ds of all) {
    const walkIns = ds.customers.filter((c) => !c.hasAccount).length / ds.customers.length;
    assert.ok(walkIns > 0.06 && walkIns < 0.2, `${ds.shops[0].slug} walk-in customers ${walkIns}`);
    const barbers = ds.memberships.filter((x) => x.roles.includes('barber')).length;
    const days = new Set(ds.appointments.map((x) => x.dayKey)).size;
    assert.ok(ds.appointments.length / (barbers * days) < 6, 'no tenant exceeds 6 per barber-day on average');
    assert.ok(ds.products.length === 14 && ds.products.filter((p) => p.internalUse).length === 4);
    assert.strictEqual(ds.holidays.length >= 6, true);
  }
});

test('the archetypes match the study: names, cities, zones, currencies, team sizes', () => {
  const want = [
    ['Old Mill Barbers', 'Millbrook', 'America/New_York', 'USD', 4], ['Neon Fade Studio', 'Eastgate', 'America/Chicago', 'USD', 5], ['The Gilded Chair', 'Hallworth', 'Europe/London', 'GBP', 4],
    ['Corner Cuts and Co', 'Westbrook', 'America/Toronto', 'CAD', 3], ['Beard and Blade Lab', 'Northhaven', 'Europe/Berlin', 'EUR', 4], ['Studio Nine Unisex', 'Southport', 'Australia/Sydney', 'AUD', 5],
  ];
  assert.deepStrictEqual(TENANTS.map((t) => [t.name, t.city, t.tz, t.currency, t.team.filter((x) => x[2].includes('barber')).length]), want);
  assert.deepStrictEqual(a.order, TENANTS.map((t) => t.slug));
  assert.deepStrictEqual(a.tenants['studio-nine'].chairs.filter((c) => c.kind === 'basin').length, 2);
  assert.strictEqual(a.tenants['beard-blade-lab'].shops[0].operatingModel, 'cooperative');
  assert.ok(a.tenants['beard-blade-lab'].memberships.some((x) => x.employmentKind === 'chair_renter'));
  const price = (slug, svc) => a.tenants[slug].services.find((s) => s.name === svc).priceCents;
  assert.ok(price('old-mill', 'Classic cut') >= 3200 && price('old-mill', 'Classic cut') <= 4500);
  assert.ok(price('gilded-chair', 'Full ritual') >= 14000 && price('gilded-chair', 'Full ritual') <= 18000);
  const theme = a.tenants['neon-fade'].shopThemes[0];
  assert.deepStrictEqual([theme.seed, theme.variant], ['#6D3FE0', 'vibrant']);
  assert.ok(a.tenants['gilded-chair'].clubPlans.some((p) => p.priceCents === 12000));
  assert.strictEqual(a.tenants['old-mill'].clubPlans.length, 1);
  assert.strictEqual(a.tenants['corner-cuts'].clubPlans.length, 1);
});

test('determinism: the same options give the same dataset, another seed gives a different one', () => {
  const b = g.generateAll({});
  assert.strictEqual(JSON.stringify(b.tenants), json);
  const c = g.generateAll({seed: 'another'});
  assert.notStrictEqual(JSON.stringify(c.tenants['old-mill']), JSON.stringify(a.tenants['old-mill']));
  assert.strictEqual(c.tenants['old-mill'].appointments.length > 0, true);
  const one = g.generateTenant('neon-fade', {});
  assert.strictEqual(JSON.stringify(one), JSON.stringify(a.tenants['neon-fade']));
});

test('the world is lazy per tenant and memoised', () => {
  const w = g.createWorld({});
  assert.deepStrictEqual(w.loaded(), []);
  const ds = w.get('gilded-chair');
  assert.deepStrictEqual(w.loaded(), ['gilded-chair']);
  assert.strictEqual(w.get('gilded-chair'), ds);
  assert.throws(() => w.get('nope'), /unknown tenant/);
});

test('the window is 6 months back and 3 months ahead of the fixed anchor, now is the anchor instant', () => {
  assert.strictEqual(g.ANCHOR_ISO, '2026-06-15T09:00:00.000Z');
  assert.strictEqual(a.nowMs, Date.UTC(2026, 5, 15, 9, 0, 0));
  for (const ds of Object.values(a.tenants)) {
    assert.strictEqual(ds.meta.window, 'default');
    assert.strictEqual(ds.meta.fromDay, m.localDayKey(ds.shops[0].tz, a.nowMs).replace(/^2026-06-/, '2025-12-'));
    assert.strictEqual(ds.meta.toDay.slice(0, 7), '2026-09');
    assert.ok(ds.appointments.every((x) => x.dayKey >= ds.meta.fromDay && x.dayKey <= ds.meta.toDay));
  }
});

test('the large option: one tenant is generated with the bigger window and client count', () => {
  const small = g.clientCount('studio-nine', 'default');
  const large = g.clientCount('studio-nine', 'large');
  assert.strictEqual(small, 130);
  assert.ok(large > small);
  assert.strictEqual(TENANTS.reduce((s, t) => s + g.clientCount(t.slug, 'large'), 0), 1500);
  const ds = g.generateTenant('corner-cuts', {window: 'large'});
  assert.strictEqual(ds.meta.window, 'large');
  assert.strictEqual(ds.meta.fromDay, '2025-06-15');
  assert.strictEqual(ds.customers.length, g.clientCount('corner-cuts', 'large'));
  assert.ok(ds.appointments.length > a.tenants['corner-cuts'].appointments.length * 1.5);
});

test('another anchor moves the window', () => {
  const ds = g.generateTenant('old-mill', {anchor: '2026-09-01T12:00:00.000Z'});
  assert.strictEqual(ds.meta.nowDay, '2026-09-01');
  assert.strictEqual(ds.meta.fromDay, '2026-03-01');
  assert.ok(ds.appointments.some((x) => x.status === 'done') && ds.appointments.some((x) => x.status === 'confirmed'));
});

test('status mix: done, no-show and cancelled rates are plausible, today has a spread', () => {
  const all = Object.values(a.tenants).flatMap((ds) => ds.appointments);
  const past = all.filter((x) => x.startMs < a.nowMs);
  const rate = (s) => past.filter((x) => x.status === s).length / past.length;
  assert.ok(rate('no_show') > 0.03 && rate('no_show') < 0.12, `no-show ${rate('no_show')}`);
  assert.ok(rate('cancelled') > 0.05 && rate('cancelled') < 0.13, `cancelled ${rate('cancelled')}`);
  assert.ok(rate('done') > 0.78, `done ${rate('done')}`);
  const future = all.filter((x) => x.startMs >= a.nowMs);
  assert.ok(future.length > 300 && future.every((x) => x.status !== 'done' && x.status !== 'no_show'));
  assert.ok(future.some((x) => x.status === 'proposed'));
  // at the fixed anchor (Monday 09:00 UTC) most shops are closed, so look at a Wednesday afternoon for the in-service mix
  const live = g.generateTenant('neon-fade', {anchor: '2026-06-17T20:20:00.000Z'}).appointments.filter((x) => x.dayKey === '2026-06-17');
  assert.ok(live.some((x) => x.status === 'done') && live.some((x) => x.status === 'confirmed') && live.some((x) => x.status === 'in_service'), 'today has done, in service and booked visits');
  const urban = a.tenants['neon-fade'].appointments;
  const premium = a.tenants['gilded-chair'].appointments;
  const ns = (l) => l.filter((x) => x.status === 'no_show').length / l.filter((x) => x.startMs < a.nowMs).length;
  assert.ok(ns(urban) > ns(premium), 'urban no-show rate above premium');
});

test('distributions: weekday peaks, tips, split payments, repeat visits', () => {
  const ds = a.tenants['old-mill'];
  const byWd = [0, 0, 0, 0, 0, 0, 0];
  for (const x of ds.appointments) byWd[new Date(`${x.dayKey}T12:00:00Z`).getUTCDay()] += 1;
  assert.strictEqual(byWd[0] + byWd[1], 0, 'closed Sunday and Monday');
  assert.ok(byWd[6] > byWd[2], 'Saturday busier than Tuesday');
  const pays = Object.values(a.tenants).flatMap((t) => t.payments.filter((p) => p.appointmentId));
  const tipShare = pays.filter((p) => p.tipCents > 0).length / pays.length;
  assert.ok(tipShare > 0.35 && tipShare < 0.55, `tip share ${tipShare}`);
  const splitShare = pays.filter((p) => p.method === 'split').length / pays.length;
  assert.ok(splitShare > 0.08 && splitShare < 0.25, `split share ${splitShare}`);
  const mid = pays.filter((p) => p.tipCents > 0).map((p) => p.tipCents / p.billCents).sort((x, y) => x - y);
  assert.ok(mid[Math.floor(mid.length / 2)] > 0.1 && mid[Math.floor(mid.length / 2)] < 0.2, 'median tip about 15 percent');
  const visits = new Map();
  for (const x of ds.appointments) if (x.customerId && x.status === 'done') visits.set(x.customerId, (visits.get(x.customerId) || 0) + 1);
  assert.ok([...visits.values()].filter((n) => n >= 3).length > ds.customers.length * 0.4, 'repeat visits');
});

test('the study knobs: club share, recurrence share, add-on attach, products', () => {
  const share = (slug) => a.tenants[slug].clubMemberships.length / a.tenants[slug].customers.length;
  for (const t of TENANTS) assert.ok(share(t.slug) > 0.04 && share(t.slug) < 0.2, `${t.slug} club share ${share(t.slug)}`);
  for (const slug of ['corner-cuts', 'studio-nine']) {
    const ds = a.tenants[slug];
    const sh = new Set(ds.series.map((s) => s.customerId)).size / ds.customers.length;
    assert.ok(sh > bySlug(slug).recurrenceShareBps / 10000 - 0.04 && sh < bySlug(slug).recurrenceShareBps / 10000 + 0.04, `${slug} series share ${sh}`);
  }
  assert.strictEqual(a.tenants['old-mill'].series.length, 0);
  const attach = (slug) => { const d = a.tenants[slug]; const withAddon = new Set(d.appointmentItems.filter((i) => i.addonId).map((i) => i.appointmentId)).size; return withAddon / d.appointments.filter((x) => x.status === 'done').length; };
  assert.ok(attach('beard-blade-lab') > attach('old-mill'), 'the beard lab attaches more add-ons');
  const salesPerDay = (slug) => a.tenants[slug].sales.length / (a.tenants[slug].memberships.filter((x) => x.roles.includes('barber')).length * 150);
  assert.ok(salesPerDay('beard-blade-lab') > salesPerDay('old-mill') * 1.5, 'the beard lab sells more products');
});

test('commission rows are labelled as an estimate everywhere', () => {
  for (const ds of Object.values(a.tenants)) {
    assert.ok(ds.commissionPeriods.every((p) => p.estimate === true));
    assert.ok(ds.commissionLines.every((l) => l.estimate === true));
  }
});

test('no real person or brand: invented ASCII names with example addresses', () => {
  for (const ds of Object.values(a.tenants)) {
    for (const c of ds.customers) { assert.match(c.email, /@example\.(com|org|net)$/); assert.match(c.firstName, /^[A-Za-z]+$/); }
    for (const p of ds.people) assert.match(p.email, /@example\.(com|org|net)$/);
  }
});
