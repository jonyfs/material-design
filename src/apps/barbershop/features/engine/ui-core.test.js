const test = require('node:test');
const assert = require('node:assert');
const gen = require('./generate');
const q = require('./queries');
const m = require('./model');
const ui = require('./ui-core');

const world = gen.createWorld({});
const old = world.get('old-mill');
const HOUR = 3600000;

test('bookingStart: the anchor Monday is closed at Old Mill, so the booking day falls forward to the next open day', () => {
  const s = ui.bookingStart(old);
  assert.strictEqual(old.meta.nowDay, '2026-06-15');
  assert.strictEqual(s.fellBack, true);
  assert.strictEqual(s.dayKey, '2026-06-16');
  assert.strictEqual(s.nowMs, old.meta.nowMs, 'now never moves: only the first bookable day does');
});

test('bookingStart: a shop that is open on the anchor day keeps it, and every tenant gets an open day within a week', () => {
  const nf = world.get('neon-fade');
  const s = ui.bookingStart(nf);
  assert.strictEqual(s.dayKey, '2026-06-15');
  assert.strictEqual(s.fellBack, false);
  for (const slug of world.order) {
    const ds = world.get(slug);
    const b = ui.bookingStart(ds);
    assert.ok(q.isOpenDay(ds, ds.shops[0].id, b.dayKey), `${slug} open on ${b.dayKey}`);
    assert.ok(m.daysBetween(ds.meta.nowDay, b.dayKey) <= 7, `${slug} within a week`);
  }
});

test('nextOpenDay skips closed holidays and gives up with null after the horizon', () => {
  const ds = old;
  const day = ds.holidays.find((h) => h.closed);
  assert.ok(day, 'old mill has a closed holiday');
  const next = ui.nextOpenDay(ds, day.dayKey);
  assert.notStrictEqual(next, day.dayKey);
  assert.strictEqual(ui.nextOpenDay(ds, '2026-06-15', 0), null, 'closed Monday and no days to look ahead');
  assert.strictEqual(ui.nextOpenDay(ds, '2026-06-15', 1), '2026-06-16');
});

test('cardStatus maps engine statuses to AppointmentCard statuses', () => {
  assert.deepStrictEqual(m.STATUSES.map((s) => [s, ui.cardStatus(s)]), [
    ['proposed', 'scheduled'], ['confirmed', 'confirmed'], ['in_service', 'inService'], ['done', 'done'], ['no_show', 'noShow'], ['cancelled', 'cancelled'],
  ]);
});

test('slotsFor: any barber merges every barber by start time, first free barber wins; holds remove a slot', () => {
  const b = ui.bookingStart(old);
  const barbers = ui.barbersOf(old).map((x) => x.id);
  assert.ok(barbers.length >= 3);
  const all = ui.slotsFor(old, {membershipIds: barbers, durationMin: 30, dayKey: b.dayKey, nowMs: b.nowMs});
  assert.ok(all.length > 10);
  assert.deepStrictEqual(all.map((s) => s.startMs), [...new Set(all.map((s) => s.startMs))].sort((a, c) => a - c), 'unique and sorted');
  const one = all[0];
  const held = ui.slotsFor(old, {membershipIds: [one.membershipId], durationMin: 30, dayKey: b.dayKey, nowMs: b.nowMs, holds: [ui.holdOf({membershipId: one.membershipId, startMs: one.startMs, endMs: one.endMs})]});
  assert.ok(!held.some((s) => s.startMs === one.startMs), 'held slot is gone for that barber');
  const merged = ui.slotsFor(old, {membershipIds: barbers, durationMin: 30, dayKey: b.dayKey, nowMs: b.nowMs, holds: [ui.holdOf(one)]});
  assert.ok(merged.length >= all.length - 1, 'another barber may still offer that time');
});

test('quote: items snapshot the resolved price, add up to the total and carry the duration', () => {
  const b = ui.bookingStart(old);
  const barber = ui.barbersOf(old)[0];
  const slot = ui.slotsFor(old, {membershipIds: [barber.id], durationMin: 30, dayKey: b.dayKey, nowMs: b.nowMs})[0];
  const customer = old.customers.find((c) => c.hasAccount);
  const ids = old.services.slice(0, 2).map((s) => s.id);
  const qt = ui.quote(old, {serviceIds: ids, membershipId: barber.id, customerId: customer.id, startMs: slot.startMs});
  assert.strictEqual(qt.items.length, 2);
  assert.strictEqual(qt.totalCents, qt.items.reduce((a, i) => a + i.priceCents, 0));
  assert.strictEqual(qt.durationMin, old.services.slice(0, 2).reduce((a, s) => a + s.durationMin, 0));
  assert.ok(m.isMoney(qt.totalCents) && qt.totalCents > 0);
  assert.strictEqual(qt.depositCents, 0, 'old mill asks no deposit');
});

test('quote: the gilded chair asks a deposit up to the policy cap', () => {
  const gc = world.get('gilded-chair');
  const b = ui.bookingStart(gc);
  const barber = ui.barbersOf(gc)[0];
  const svc = gc.services[0];
  const slot = ui.slotsFor(gc, {membershipIds: [barber.id], durationMin: svc.durationMin, dayKey: b.dayKey, nowMs: b.nowMs})[0];
  const qt = ui.quote(gc, {serviceIds: [svc.id], membershipId: barber.id, customerId: gc.customers.find((c) => c.hasAccount).id, startMs: slot.startMs});
  assert.ok(qt.depositCents > 0 && qt.depositCents <= m.pct(qt.totalCents, 5000));
});

test('confirmCheck: a free slot passes, an own booking or a rival hold on the same time is reported as taken', () => {
  const b = ui.bookingStart(old);
  const barber = ui.barbersOf(old)[0];
  const slot = ui.slotsFor(old, {membershipIds: [barber.id], durationMin: 30, dayKey: b.dayKey, nowMs: b.nowMs})[0];
  const cand = {membershipId: barber.id, startMs: slot.startMs, endMs: slot.endMs, chairId: slot.chairId};
  assert.deepStrictEqual(ui.confirmCheck(old, cand, {holds: []}), {ok: true, conflicts: []});
  const taken = ui.confirmCheck(old, cand, {holds: [ui.holdOf({membershipId: barber.id, startMs: slot.startMs + 15 * 60000, endMs: slot.endMs + 15 * 60000})]});
  assert.strictEqual(taken.ok, false);
  assert.strictEqual(taken.conflicts[0].kind, 'barber');
  const closed = ui.confirmCheck(old, {...cand, startMs: slot.startMs - 8 * HOUR, endMs: slot.endMs - 8 * HOUR}, {holds: []});
  assert.strictEqual(closed.ok, false);
  assert.strictEqual(closed.conflicts[0].kind, 'hours');
});

test('cancelPreview: free before the deadline, a fee after it, and the deposit is split between kept and refunded', () => {
  const policy = old.cancellationPolicies.find((p) => p.version === 2) || old.cancellationPolicies[0];
  const start = old.meta.nowMs + 48 * HOUR;
  const base = {startMs: start, totalCents: 4000, depositCents: 0, policyVersion: policy.version, customerId: old.customers[0].id};
  const early = ui.cancelPreview(old, base, old.meta.nowMs);
  assert.strictEqual(early.fee.outcome, 'free');
  assert.strictEqual(early.freeUntilMs, start - policy.freeCancelHours * HOUR);
  const late = ui.cancelPreview(old, base, start - 2 * HOUR);
  assert.strictEqual(late.fee.outcome, 'fee');
  assert.ok(late.fee.feeCents > 0 && late.fee.feeCents <= base.totalCents);
  const dep = ui.cancelPreview(old, {...base, depositCents: 2000}, start - 2 * HOUR);
  assert.strictEqual(dep.fee.depositKeptCents + dep.fee.depositRefundCents, 2000);
});

test('ribbon: free bands and busy blocks of one barber and one day, in minutes, never overlapping', () => {
  const b = ui.bookingStart(old);
  const barber = ui.barbersOf(old)[0];
  const r = ui.ribbon(old, barber.id, b.dayKey, {holds: []});
  assert.ok(r.work.length >= 1 && r.free.length >= 1);
  for (const f of r.free) for (const x of r.busy) assert.ok(f.endMin <= x.startMin || x.endMin <= f.startMin, 'free and busy never overlap');
  const held = ui.ribbon(old, barber.id, b.dayKey, {holds: [ui.holdOf({membershipId: barber.id, startMs: m.zonedToUtc(old.shops[0].tz, b.dayKey, r.free[0].startMin), endMs: m.zonedToUtc(old.shops[0].tz, b.dayKey, r.free[0].startMin + 30)})]});
  assert.ok(held.busy.some((x) => x.startMin === r.free[0].startMin && x.endMin === r.free[0].startMin + 30));
});

test('snapStart: the chair pill lands on the nearest valid start of the step, never inside a busy block', () => {
  const free = [{startMin: 540, endMin: 600}, {startMin: 660, endMin: 720}];
  assert.strictEqual(ui.snapStart(free, 30, 15, 545), 540);
  assert.strictEqual(ui.snapStart(free, 30, 15, 558), 555);
  assert.strictEqual(ui.snapStart(free, 30, 15, 625), 660, 'nudged away from the busy gap to the closest free start');
  assert.strictEqual(ui.snapStart(free, 90, 15, 600), null, 'nothing fits');
});

test('waitlist position counts the clients ahead in the engine queue for the same freed slot', () => {
  const entry = old.waitlistEntries.find((e) => e.status === 'waiting');
  assert.ok(entry);
  const pos = ui.queuePosition(old, {membershipId: entry.membershipId || ui.barbersOf(old)[0].id, startMs: m.zonedToUtc(old.shops[0].tz, entry.fromDay, 600), endMs: m.zonedToUtc(old.shops[0].tz, entry.fromDay, 630), createdAtMs: entry.createdAt + 1});
  assert.ok(Number.isInteger(pos) && pos >= 1);
});

test('claimOffer: a second accept of the same offer is refused once the first has taken it', () => {
  let live = {offer: {entryId: 'e1', startMs: 100}};
  const read = () => live.offer;
  const offer = {entryId: 'e1', startMs: 100};
  assert.strictEqual(ui.claimOffer(read, offer), true);
  live = {offer: null};
  assert.strictEqual(ui.claimOffer(read, offer), false, 'the first accept cleared the offer');
  live = {offer: {entryId: 'e1', startMs: 200}};
  assert.strictEqual(ui.claimOffer(read, offer), false, 'a moved offer is not the one that was accepted');
});

test('singleFlight: one run at a time, released by the callback, and released when the run throws', () => {
  const gate = ui.singleFlight();
  let runs = 0;
  let release = () => {};
  assert.strictEqual(gate.run((r) => { runs += 1; release = r; }), true);
  assert.strictEqual(gate.run(() => { runs += 1; }), false, 'a second press while the first is in flight is ignored');
  assert.strictEqual(runs, 1);
  release();
  assert.strictEqual(gate.run(() => { runs += 1; }), true, 'released: the next run starts');
  const gate2 = ui.singleFlight();
  assert.throws(() => gate2.run(() => { throw new Error('check failed'); }), /check failed/);
  assert.strictEqual(gate2.run(() => undefined), true, 'a throw before the work is scheduled must not lock the gate');
});
