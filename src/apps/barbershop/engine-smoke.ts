/**
 * Compile-time smoke test. tsconfig has skipLibCheck, so the hand-written .d.ts files are only checked where code uses them;
 * this file uses them the way a screen will (default import, then unwrap the CommonJS interop) and reads typed fields.
 * It is not imported by the app and has no runtime effect.
 */
import ModelModule from './model';
import GeneratorModule from './generate';
import QueriesModule from './queries';
import TenantsModule from './tenants';

const unwrap = <T>(mod: T): T => (mod as {default?: T}).default ?? mod;
export const model = unwrap(ModelModule);
export const generator = unwrap(GeneratorModule);
export const queries = unwrap(QueriesModule);
export const tenants = unwrap(TenantsModule);

export function smoke(slug: string): {revenue: string; first: string; slots: number; segments: number; fee: number; tenant: string} {
  const ds = generator.createWorld({window: 'default'}).get(slug);
  const shop = ds.shops[0];
  const barber = ds.memberships.find((x) => x.roles.includes('barber'));
  const first = ds.appointments[0];
  const kpis = queries.kpis(ds, {fromDay: ds.meta.fromDay, toDay: ds.meta.nowDay});
  const slots = barber ? queries.availableSlots(ds, {membershipId: barber.id, durationMin: 30, dayKey: ds.meta.nowDay}) : [];
  const policy = ds.cancellationPolicies[0];
  const fee = queries.cancellationFee({
    policy: {version: 1, freeCancelHours: 12, feeKind: 'fixed', feeValue: 1000, depositMaxPercent: 50, repeatNoShowCount: 2, repeatNoShowDays: 90, offerWindowMin: 30, shortNoticeWindowMin: 10},
    totalCents: first.totalCents, depositCents: 0, startMs: first.startMs, kind: 'cancel', cancelledAtMs: first.startMs - 1, priorNoShows: 0, noticeSent: true,
  });
  const segments = queries.segments(ds, ds.meta.nowMs);
  return {
    revenue: model.formatMoney(kpis.revenueCents, shop.currency),
    first: model.canTransition(first.status, 'done') ? 'can finish' : policy.id,
    slots: slots.length,
    segments: segments.lost.length + segments.at_risk.length,
    fee: fee.feeCents,
    tenant: tenants.bySlug(slug)?.name ?? shop.name,
  };
}
