import {model} from '../engine/engine';
import type {Dataset} from '../engine/engine';

/** Money in the shop currency, formatted at render time (no currency glyph exists in source). */
export const money = (cents: number, currency: string) => model.formatMoney(cents, currency, 'en-US');

const cache = new Map<string, Intl.DateTimeFormat>();
function dtf(tz: string, opts: Intl.DateTimeFormatOptions, key: string) {
  const k = `${tz}|${key}`;
  let f = cache.get(k);
  if (!f) { f = new Intl.DateTimeFormat('en-US', {timeZone: tz, ...opts}); cache.set(k, f); }
  return f;
}
/** "4:30 PM" in the shop zone. */
export const timeOf = (ms: number, tz: string) => dtf(tz, {hour: 'numeric', minute: '2-digit'}, 'time').format(ms);
/** "Tue, Jun 16" in the shop zone. */
export const dayOf = (ms: number, tz: string) => dtf(tz, {weekday: 'short', month: 'short', day: 'numeric'}, 'day').format(ms);
/** "Tuesday" in the shop zone. */
export const weekdayOf = (ms: number, tz: string) => dtf(tz, {weekday: 'long'}, 'wd').format(ms);
/** "Jun 16, 2026". */
export const dateOf = (ms: number, tz: string) => dtf(tz, {year: 'numeric', month: 'short', day: 'numeric'}, 'date').format(ms);
/** Minutes from local midnight as "9:30 AM" (a time of day, not an instant). */
export const minutesLabel = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const mm = String(min % 60).padStart(2, '0');
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
};
/** "45 min" or "1 h 30 min". */
export const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`);

/** Display name of a person row of the dataset. */
export const personName = (ds: Dataset, personId: string) => {
  const p = ds.people.find((x) => x.id === personId);
  return p ? `${p.firstName} ${p.lastName}` : 'Team member';
};
/** First name only, for greetings. */
export const firstName = (full: string) => full.split(' ')[0] ?? full;
