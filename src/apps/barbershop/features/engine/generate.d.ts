/** Types of the CommonJS generator in generate.js. Tables the UI reads most are typed; the rest are loose rows. */
import type {Status, Origin, PaymentMethod, ClubStatus, OperatingModel, PlanKey, Role, EmploymentKind} from './model';
import type {ThemeData} from '../../tenants';

/** Any row of a table: every row has an id, the rest is documented in docs/barber-suite.md. */
export interface Row { id: string; [field: string]: unknown }
export type TableKey =
  | 'shops' | 'people' | 'memberships' | 'chairs' | 'shopThemes' | 'bookingPolicies' | 'cancellationPolicies' | 'businessHours' | 'holidays'
  | 'workScheduleSlots' | 'timeOff' | 'services' | 'servicePrices' | 'addons' | 'priceRules' | 'bundles' | 'bundleBalances' | 'customers' | 'customerNotes'
  | 'appointments' | 'appointmentItems' | 'statusHistory' | 'appointmentFees' | 'reviews' | 'reminders' | 'series' | 'exceptions' | 'waitlistEntries'
  | 'waitlistOffers' | 'payments' | 'paymentLines' | 'tips' | 'refunds' | 'products' | 'stockMovements' | 'sales' | 'saleLines' | 'clubPlans'
  | 'clubMemberships' | 'clubUsage' | 'clubCharges' | 'segmentPolicies' | 'campaigns' | 'notifications' | 'subscriptions' | 'subscriptionInvoices'
  | 'commissionRules' | 'commissionPeriods' | 'commissionLines' | 'payouts' | 'priceAgreements';

export interface Meta { version: number; slug: string; code: string; seed: string; window: 'default' | 'large'; anchorMs: number; nowMs: number; nowDay: string; fromDay: string; toDay: string }
export interface Shop { id: string; name: string; slug: string; code: string; archetype: string; tagline: string; city: string; tz: string; currency: string; operatingModel: OperatingModel; plan: PlanKey }
export interface ShopTheme extends ThemeData { id: string; shopId: string }
export interface Membership { id: string; shopId: string; personId: string; roles: Role[]; employmentKind: EmploymentKind; status: string; chairId: string | null; specialties: string[]; shapeId: string; rank?: number }
export interface Service { id: string; shopId: string; key: string; name: string; category: string; durationMin: number; priceCents: number; minCents: number; maxCents: number; active: boolean; waitMin: number; needsBasin: boolean; addonIds: string[]; clubCovered: boolean }
export interface Customer { id: string; shopId: string; firstName: string; lastName: string; email: string; phone: string; hasAccount: boolean; isDependant: boolean; guardianId: string | null; createdAt: number; favoriteMembershipId: string; consent: {marketing: boolean; sms: boolean; email: boolean}; preferences: {styleNote: string; usualMin: number} }
export interface Appointment {
  id: string; shopId: string; customerId: string | null; walkInName: string | null; membershipId: string; chairId: string; basinId: string | null;
  startMs: number; endMs: number; dayKey: string; status: Status; noShowKind: string | null; origin: Origin; bookedAt: number;
  arrivedAt: number | null; startedAt: number | null; finishedAt: number | null; cancelledAt: number | null; seriesId: string | null;
  totalCents: number; depositCents: number; depositStatus: string; discountReason: string | null; policyVersion: number;
}
export interface AppointmentItem { id: string; appointmentId: string; serviceId: string | null; addonId: string | null; nameSnapshot: string; priceCentsSnapshot: number; durationMinSnapshot: number; source: string; ruleId: string | null }
export interface Payment { id: string; appointmentId: string | null; saleId: string | null; method: PaymentMethod; billCents: number; tipCents: number; amountCents: number; depositAppliedCents: number; status: string; providerFeeCents: number; platformFeeCents: number; paidAt: number; settledAt: number; payoutAt: number; tenders?: {method: string; amountCents: number}[] }
export interface ClubMembership { id: string; planId: string; customerId: string; status: ClubStatus; priceCentsSnapshot: number; startedAt: number; nextChargeAt: number | null; history: {status: ClubStatus; at: number}[]; pastDueSince: number | null }

export type Dataset = Omit<{[K in TableKey]: Row[]}, 'shops' | 'shopThemes' | 'memberships' | 'services' | 'customers' | 'appointments' | 'appointmentItems' | 'payments' | 'clubMemberships'> & {
  meta: Meta; shops: Shop[]; shopThemes: ShopTheme[]; memberships: Membership[]; services: Service[]; customers: Customer[];
  appointments: Appointment[]; appointmentItems: AppointmentItem[]; payments: Payment[]; clubMemberships: ClubMembership[];
};
export interface Options { window?: 'default' | 'large'; anchor?: string | number; seed?: string }
export interface World { order: string[]; nowMs: number; options: Required<Pick<Options, 'window' | 'seed'>> & {anchorMs: number}; get(slug: string): Dataset; loaded(): string[] }
export interface AllTenants { tenants: Record<string, Dataset>; order: string[]; nowMs: number; options: World['options'] }
interface Generator {
  ANCHOR_ISO: string;
  DEFAULT_SEED: string;
  generateTenant(slug: string, options?: Options): Dataset;
  generateAll(options?: Options): AllTenants;
  createWorld(options?: Options): World;
  clientCount(slug: string, window: 'default' | 'large'): number;
}
declare const generator: Generator;
export default generator;
