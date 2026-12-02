/*
 * Barber Suite data model: enums, the appointment status machine, money helpers (integer minor units, formatting only
 * at runtime through Intl), time helpers (UTC epoch ms plus one IANA zone per tenant, DST-safe local-day buckets) and
 * the entity and foreign-key catalogue the integrity tests walk. Pure and CommonJS; nothing here reads the real clock.
 * Names, cities and amounts in this app are invented. Money is never stored with a currency symbol.
 */

// ---------------------------------------------------------------- enums
const STATUSES = ['proposed', 'confirmed', 'in_service', 'done', 'no_show', 'cancelled'];
/** Legal appointment status changes. `done -> cancelled` does not exist: cancelling afterwards is a refund. */
const TRANSITIONS = {
  proposed: ['confirmed', 'cancelled'],
  confirmed: ['in_service', 'no_show', 'cancelled'],
  in_service: ['done'],
  done: [],
  no_show: ['confirmed'],
  cancelled: [],
};
const INITIAL_STATUSES = ['proposed', 'confirmed'];
const ROLES = ['owner', 'manager', 'front_desk', 'barber'];
const EMPLOYMENT_KINDS = ['owner_operator', 'employee', 'chair_renter'];
const OPERATING_MODELS = ['solo', 'team', 'cooperative'];
const PLANS = {starter: {barbers: 1, priceCents: 1500}, team: {barbers: 3, priceCents: 4900}, studio: {barbers: 6, priceCents: 9900}};
const EXTRA_SEAT_CENTS = 900;
const ORIGINS = ['online', 'counter', 'walk_in', 'recurrence', 'waitlist', 'club'];
const NO_SHOW_KINDS = ['absent', 'gave_up_waiting'];
const CANCELLATION_OUTCOMES = ['free', 'fee', 'waived'];
const PAYMENT_METHODS = ['cash', 'card', 'instant', 'split'];
const TENDER_METHODS = ['cash', 'card', 'instant'];
const PAYMENT_LINE_KINDS = ['service', 'product', 'tip', 'fee', 'deposit'];
const PAYMENT_STATUSES = ['pending', 'settled', 'refunded', 'partially_refunded'];
const TIME_OFF_REASONS = ['day_off', 'vacation', 'course', 'lunch', 'other'];
const FREQUENCIES = ['weekly', 'biweekly', 'every_3_weeks', 'monthly_by_weekday'];
const SERIES_STATES = ['active', 'paused', 'in_conflict', 'ended'];
const EXCEPTION_KINDS = ['pending', 'proposed', 'skipped', 'moved', 'cancelled'];
const WAITLIST_STATUSES = ['waiting', 'offered', 'booked', 'expired', 'left'];
const OFFER_RESULTS = ['open', 'accepted', 'declined', 'expired'];
const STOCK_KINDS = ['entry', 'sale', 'internal_use', 'loss', 'breakage', 'count_adjust'];
const SEGMENTS = ['new', 'loyal', 'at_risk', 'lost', 'high_value'];
const CLUB_STATUSES = ['active', 'past_due', 'suspended', 'paused', 'cancel_at_period_end', 'closed', 'withdrawn'];
const CLUB_TRANSITIONS = {
  active: ['past_due', 'paused', 'cancel_at_period_end', 'withdrawn'],
  past_due: ['active', 'suspended', 'withdrawn'],
  suspended: ['active', 'closed'],
  paused: ['active'],
  cancel_at_period_end: ['active', 'closed', 'withdrawn'],
  closed: [],
  withdrawn: [],
};
/** Dunning defaults in days: retry every 3, suspend after 10, close after 30 (club memberships). */
const DUNNING = {retryDays: 3, suspendDays: 10, closeDays: 30};
/** Shop subscription: retry every 3 days, suspended after 14. */
const SUBSCRIPTION_DUNNING = {retryDays: 3, suspendDays: 14};
const SUBSCRIPTION_STATUSES = ['active', 'past_due', 'suspended', 'cancelled'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_SEGMENT_POLICY = {newDays: 60, loyalMinVisits: 4, atRiskFactorX100: 200, lostFactorX100: 400, highValuePercent: 10};
const DEFAULT_BOOKING_POLICY = {slotStepMin: 15, holdMin: 5, minLeadMin: 60, maxFutureDays: 90, maxFutureAppointments: 3, maxReschedules: 3, requirePhone: true};

const canTransition = (from, to) => Array.isArray(TRANSITIONS[from]) && TRANSITIONS[from].includes(to);
const canClubTransition = (from, to) => Array.isArray(CLUB_TRANSITIONS[from]) && CLUB_TRANSITIONS[from].includes(to);
/** An active appointment holds its barber and chair; cancelled and no_show free them. */
const isActive = (status) => status !== 'cancelled' && status !== 'no_show';
const isAscii = (s) => !/[^\x00-\x7f]/.test(s);

// ---------------------------------------------------------------- money
const isMoney = (n) => typeof n === 'number' && Number.isSafeInteger(n);
/** Integer division rounded half up (half away from zero for negatives). The one rounding primitive. */
function roundDiv(num, den) {
  const neg = num < 0;
  const q = Math.floor((2 * Math.abs(num) + den) / (2 * den));
  return neg ? -q : q;
}
/** `bps` basis points of `cents`. */
const pct = (cents, bps) => roundDiv(cents * bps, 10000);
/**
 * Splits total over weights; the remainder lands on `remainderIndex` (default: the last part).
 * All-zero weights give the whole total to the remainder part. Empty or invalid input throws a RangeError
 * instead of returning a wrong split: a loose cent here would break every payout reconciliation.
 */
function allocate(total, weights, remainderIndex = weights.length - 1) {
  if (!Number.isSafeInteger(total)) throw new RangeError('allocate: total must be an integer');
  if (!Array.isArray(weights) || weights.length === 0) throw new RangeError('allocate: weights must not be empty');
  if (weights.some((w) => !Number.isFinite(w) || w < 0)) throw new RangeError('allocate: weights must be finite and not negative');
  if (!Number.isInteger(remainderIndex) || remainderIndex < 0 || remainderIndex >= weights.length) throw new RangeError('allocate: remainder index is outside the parts');
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map((w) => (sum > 0 ? Math.floor((total * w) / sum) : 0));
  out[remainderIndex] += total - out.reduce((a, b) => a + b, 0);
  return out;
}
const fmtCache = new Map();
function numberFormat(currency, locale) {
  const k = `${locale}|${currency}`;
  let f = fmtCache.get(k);
  if (!f) { f = new Intl.NumberFormat(locale, {style: 'currency', currency}); fmtCache.set(k, f); }
  return f;
}
const minorDigits = (currency) => numberFormat(currency, 'en-US').resolvedOptions().maximumFractionDigits;
/** The only place a currency symbol is produced: at render time, from integer minor units. */
const formatMoney = (cents, currency, locale = 'en-US') => numberFormat(currency, locale).format(cents / 10 ** minorDigits(currency));

// ---------------------------------------------------------------- time
const pad2 = (n) => (n < 10 ? `0${n}` : String(n));
const parseDay = (k) => [Number(k.slice(0, 4)), Number(k.slice(5, 7)), Number(k.slice(8, 10))];
const dayCache = new Map();
/** Midnight UTC of a day key. Memoised: the generator asks for the same few hundred days millions of times. */
const dayToUtc = (k) => { let v = dayCache.get(k); if (v === undefined) { const [y, mo, d] = parseDay(k); v = Date.UTC(y, mo - 1, d); dayCache.set(k, v); } return v; };
const utcToDay = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`; };
const addCache = new Map();
const addDays = (k, n) => { const key = `${k}|${n}`; let v = addCache.get(key); if (v === undefined) { v = utcToDay(dayToUtc(k) + n * 86400000); addCache.set(key, v); } return v; };
const daysBetween = (a, b) => Math.round((dayToUtc(b) - dayToUtc(a)) / 86400000);
const weekdayOf = (k) => Math.floor(dayToUtc(k) / 86400000 + 4) % 7;
function dayRange(from, to) { const out = []; for (let k = from; k <= to; k = addDays(k, 1)) out.push(k); return out; }

const tzFormats = new Map();
const offsetCache = new Map();
let lastTz = null;
let lastMap = null;
function tzFormat(tz) {
  let f = tzFormats.get(tz);
  if (!f) { f = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}); tzFormats.set(tz, f); }
  return f;
}
/** Offset of the zone from UTC in minutes at an instant. Computed through Intl and cached per hour bucket. */
function offsetMinutes(tz, ms) {
  const bucket = Math.floor(ms / 3600000);
  let perTz = lastTz === tz ? lastMap : offsetCache.get(tz);
  if (!perTz) { perTz = new Map(); offsetCache.set(tz, perTz); }
  lastTz = tz; lastMap = perTz;
  let off = perTz.get(bucket);
  if (off === undefined) {
    const t = bucket * 3600000;
    const v = {};
    for (const p of tzFormat(tz).formatToParts(t)) if (p.type !== 'literal') v[p.type] = Number(p.value);
    off = Math.round((Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second) - t) / 60000);
    perTz.set(bucket, off);
  }
  return off;
}
/** Local calendar facts of an instant in a zone: {dayKey, minuteOfDay, weekday}. DST-safe. */
function localParts(tz, ms) {
  const local = ms + offsetMinutes(tz, ms) * 60000;
  const d = new Date(local);
  return {dayKey: utcToDay(local), minuteOfDay: d.getUTCHours() * 60 + d.getUTCMinutes(), weekday: d.getUTCDay()};
}
const localDayKey = (tz, ms) => localParts(tz, ms).dayKey;
/** Instant of `minuteOfDay` on local day `dayKey` in the zone. A time inside a spring-forward gap lands just after it. */
const flatDays = new Map();
function zonedToUtc(tz, dayKey, minuteOfDay) {
  const base = dayToUtc(dayKey);
  let perTz = flatDays.get(tz);
  if (!perTz) { perTz = new Map(); flatDays.set(tz, perTz); }
  let flat = perTz.get(dayKey);
  if (flat === undefined) {
    // a day whose offset is the same at both ends has no transition: one lookup serves every minute of it
    const a = offsetMinutes(tz, base - 14 * 3600000);
    flat = a === offsetMinutes(tz, base + 38 * 3600000) && a === offsetMinutes(tz, base) ? a : null;
    perTz.set(dayKey, flat);
  }
  if (flat !== null) return base + minuteOfDay * 60000 - flat * 60000;
  const guess = base + minuteOfDay * 60000;
  const t1 = guess - offsetMinutes(tz, guess) * 60000;
  return guess - offsetMinutes(tz, t1) * 60000;
}
const startOfLocalDay = (tz, dayKey) => zonedToUtc(tz, dayKey, 0);
const endOfLocalDay = (tz, dayKey) => startOfLocalDay(tz, addDays(dayKey, 1));

// ---------------------------------------------------------------- ids and catalogue
/** Monotonic ids per kind, prefixed with the tenant code: om_ap1, om_ap2... */
function idFactory(code) {
  const counters = {};
  return (kind) => { counters[kind] = (counters[kind] || 0) + 1; return `${code}_${kind}${counters[kind]}`; };
}

/** The 49 entities of the study (study: true) plus two the engine needs: payout and price_agreement. */
const ENTITIES = [
  ['shop', 'shops'], ['person', 'people'], ['membership', 'memberships'], ['chair', 'chairs'], ['shop_theme', 'shopThemes'],
  ['booking_policy', 'bookingPolicies'], ['cancellation_policy', 'cancellationPolicies'], ['business_hours', 'businessHours'], ['holiday', 'holidays'],
  ['work_schedule_slot', 'workScheduleSlots'], ['time_off', 'timeOff'], ['service', 'services'], ['service_price', 'servicePrices'], ['addon', 'addons'],
  ['price_rule', 'priceRules'], ['bundle', 'bundles'], ['bundle_balance', 'bundleBalances'], ['customer', 'customers'], ['customer_note', 'customerNotes'],
  ['appointment', 'appointments'], ['appointment_item', 'appointmentItems'], ['status_history', 'statusHistory'], ['appointment_fee', 'appointmentFees'],
  ['review', 'reviews'], ['reminder', 'reminders'], ['recurrence_series', 'series'], ['recurrence_exception', 'exceptions'],
  ['waitlist_entry', 'waitlistEntries'], ['waitlist_offer', 'waitlistOffers'], ['payment', 'payments'], ['payment_line', 'paymentLines'], ['tip', 'tips'],
  ['refund', 'refunds'], ['product', 'products'], ['stock_movement', 'stockMovements'], ['sale', 'sales'], ['sale_line', 'saleLines'],
  ['club_plan', 'clubPlans'], ['club_membership', 'clubMemberships'], ['club_usage', 'clubUsage'], ['club_charge', 'clubCharges'],
  ['segment_policy', 'segmentPolicies'], ['campaign', 'campaigns'], ['notification', 'notifications'], ['subscription', 'subscriptions'],
  ['subscription_invoice', 'subscriptionInvoices'], ['commission_rule', 'commissionRules'], ['commission_period', 'commissionPeriods'], ['commission_line', 'commissionLines'],
  ['payout', 'payouts', false], ['price_agreement', 'priceAgreements', false],
].map(([table, key, study = true]) => ({table, key, study}));

/** [table key, field, target table key, nullable, isArray]: every reference the integrity test resolves. */
const FOREIGN_KEYS = [
  ['memberships', 'shopId', 'shops'], ['memberships', 'personId', 'people'], ['memberships', 'chairId', 'chairs', true],
  ['chairs', 'shopId', 'shops'], ['shopThemes', 'shopId', 'shops'], ['bookingPolicies', 'shopId', 'shops'], ['cancellationPolicies', 'shopId', 'shops'],
  ['businessHours', 'shopId', 'shops'], ['holidays', 'shopId', 'shops'], ['workScheduleSlots', 'membershipId', 'memberships'], ['timeOff', 'membershipId', 'memberships'],
  ['services', 'shopId', 'shops'], ['servicePrices', 'serviceId', 'services'], ['servicePrices', 'membershipId', 'memberships'],
  ['addons', 'shopId', 'shops'], ['addons', 'serviceIds', 'services', false, true], ['priceRules', 'shopId', 'shops'], ['priceRules', 'serviceIds', 'services', false, true],
  ['bundles', 'shopId', 'shops'], ['bundles', 'serviceId', 'services'], ['bundleBalances', 'bundleId', 'bundles'], ['bundleBalances', 'customerId', 'customers'],
  ['customers', 'shopId', 'shops'], ['customers', 'guardianId', 'customers', true], ['customers', 'favoriteMembershipId', 'memberships', true],
  ['customerNotes', 'customerId', 'customers'], ['customerNotes', 'authorMembershipId', 'memberships'],
  ['priceAgreements', 'customerId', 'customers'], ['priceAgreements', 'serviceId', 'services', true],
  ['appointments', 'shopId', 'shops'], ['appointments', 'customerId', 'customers', true], ['appointments', 'membershipId', 'memberships'],
  ['appointments', 'chairId', 'chairs'], ['appointments', 'basinId', 'chairs', true], ['appointments', 'seriesId', 'series', true],
  ['appointmentItems', 'appointmentId', 'appointments'], ['appointmentItems', 'serviceId', 'services', true], ['appointmentItems', 'addonId', 'addons', true],
  ['statusHistory', 'appointmentId', 'appointments'], ['appointmentFees', 'appointmentId', 'appointments'],
  ['reviews', 'appointmentId', 'appointments'], ['reviews', 'customerId', 'customers'], ['reviews', 'membershipId', 'memberships'],
  ['reminders', 'appointmentId', 'appointments'], ['series', 'shopId', 'shops'], ['series', 'customerId', 'customers'], ['series', 'membershipId', 'memberships'],
  ['series', 'serviceIds', 'services', false, true], ['exceptions', 'seriesId', 'series'], ['exceptions', 'appointmentId', 'appointments', true],
  ['waitlistEntries', 'customerId', 'customers'], ['waitlistEntries', 'membershipId', 'memberships', true], ['waitlistEntries', 'serviceIds', 'services', false, true],
  ['waitlistEntries', 'appointmentId', 'appointments', true],
  ['waitlistOffers', 'entryId', 'waitlistEntries'], ['waitlistOffers', 'membershipId', 'memberships'], ['waitlistOffers', 'sourceAppointmentId', 'appointments'],
  ['payments', 'appointmentId', 'appointments', true], ['payments', 'saleId', 'sales', true],
  ['paymentLines', 'paymentId', 'payments'], ['paymentLines', 'membershipId', 'memberships', true], ['paymentLines', 'payoutId', 'payouts'],
  ['tips', 'paymentId', 'payments'], ['tips', 'membershipId', 'memberships'], ['refunds', 'paymentId', 'payments'],
  ['payouts', 'shopId', 'shops'], ['payouts', 'membershipId', 'memberships', true],
  ['products', 'shopId', 'shops'], ['stockMovements', 'productId', 'products'], ['sales', 'shopId', 'shops'], ['sales', 'customerId', 'customers', true],
  ['sales', 'membershipId', 'memberships'], ['saleLines', 'saleId', 'sales'], ['saleLines', 'productId', 'products'],
  ['clubPlans', 'shopId', 'shops'], ['clubMemberships', 'planId', 'clubPlans'], ['clubMemberships', 'customerId', 'customers'],
  ['clubUsage', 'membershipId', 'clubMemberships'], ['clubUsage', 'appointmentId', 'appointments'], ['clubUsage', 'serviceId', 'services'],
  ['clubCharges', 'membershipId', 'clubMemberships'], ['segmentPolicies', 'shopId', 'shops'],
  ['campaigns', 'shopId', 'shops'], ['campaigns', 'recipientIds', 'customers', false, true],
  ['notifications', 'shopId', 'shops'], ['notifications', 'customerId', 'customers', true], ['subscriptions', 'shopId', 'shops'],
  ['subscriptionInvoices', 'subscriptionId', 'subscriptions'], ['commissionRules', 'membershipId', 'memberships'],
  ['commissionPeriods', 'shopId', 'shops'], ['commissionLines', 'periodId', 'commissionPeriods'], ['commissionLines', 'appointmentId', 'appointments'],
  ['commissionLines', 'membershipId', 'memberships'],
];

module.exports = {
  STATUSES, TRANSITIONS, INITIAL_STATUSES, ROLES, EMPLOYMENT_KINDS, OPERATING_MODELS, PLANS, EXTRA_SEAT_CENTS, ORIGINS, NO_SHOW_KINDS,
  CANCELLATION_OUTCOMES, PAYMENT_METHODS, TENDER_METHODS, PAYMENT_LINE_KINDS, PAYMENT_STATUSES, TIME_OFF_REASONS, FREQUENCIES, SERIES_STATES, EXCEPTION_KINDS,
  WAITLIST_STATUSES, OFFER_RESULTS, STOCK_KINDS, SEGMENTS, CLUB_STATUSES, CLUB_TRANSITIONS, DUNNING, SUBSCRIPTION_DUNNING, SUBSCRIPTION_STATUSES, MONTHS,
  DEFAULT_SEGMENT_POLICY, DEFAULT_BOOKING_POLICY, ENTITIES, FOREIGN_KEYS,
  canTransition, canClubTransition, isActive, isAscii,
  isMoney, roundDiv, pct, allocate, minorDigits, formatMoney,
  addDays, daysBetween, weekdayOf, dayRange, dayToUtc, utcToDay, offsetMinutes, localParts, localDayKey, zonedToUtc, startOfLocalDay, endOfLocalDay,
  idFactory,
};
