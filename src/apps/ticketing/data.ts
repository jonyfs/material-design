import {fixtures as f} from '../_shared';
import logicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export interface Tier { id: string; name: string; price: number; left: number }
export interface Promo { code: string; pct: number }
export interface Quote { subtotal: number; fee: number; discount: number; total: number; count: number }
export const logic = unwrap<{
  quote(t: Tier[], cart: Record<string, number>, p: Promo | null): Quote;
  applyPromo(code: string): Promo | null;
  canAdd(t: Tier[], cart: Record<string, number>, id: string): boolean;
  ticketCode(eventId: string, n: number): string;
  filterEvents<T extends {title: string; cat: string}>(e: T[], text: string, cat: string | null): T[];
  MAX_PER_ORDER: number;
  splitTotal(prices: number[], total: number): number[];
}>(logicModule);

export const CATS = ['Music', 'Food', 'Sport', 'Arts'] as const;
export interface EventItem { id: string; title: string; cat: string; day: number; hour: number; venue: string; blurb: string; tiers: Tier[] }

const venues = ['Harbor Hall', 'Willow Arena', 'Cedar Gardens', 'Atlas Theatre', 'Ember Yard', 'Summit Park'];
const base: [string, string, number, number, string][] = [
  ['Night Jazz Harbor', 'Music', 6, 20, 'An evening of invented quartets by the water.'],
  ['Street Bites Fair', 'Food', 9, 12, 'Thirty fictional food stalls and live tastings.'],
  ['City Fun Run', 'Sport', 13, 8, 'A 5 km course through Alderton old town.'],
  ['Lantern Gallery Night', 'Arts', 16, 19, 'After-hours exhibition with open studios.'],
  ['Synth Garden Live', 'Music', 21, 21, 'Electronic sets under the open sky.'],
  ['Pastry Masters Day', 'Food', 27, 11, 'Workshops and a baking showdown.'],
];
export const events: EventItem[] = base.map(([title, cat, day, hour, blurb], i) => ({
  id: `e${i + 1}`, title, cat, day, hour, blurb, venue: venues[i],
  tiers: [
    {id: 'ga', name: 'General admission', price: 25 + i * 5, left: i === 0 ? 3 : 40 - i * 4},
    {id: 'vip', name: 'VIP', price: 80 + i * 10, left: i === 0 ? 2 : 12},
  ],
}));

export const eventById = (id: string) => events.find((e) => e.id === id) ?? events[0];
export const when = (e: EventItem) => `${f.formatDay(f.daysFromAnchor(e.day))}, ${e.hour}:00`;

export const calendarEvents = events.map((e) => ({id: e.id, title: e.title, start: f.daysFromAnchor(e.day, e.hour - 9).toISOString(), end: f.daysFromAnchor(e.day, e.hour - 6).toISOString()}));

export interface Ticket { id: string; eventId: string; tier: string; code: string; status: 'valid' | 'used' | 'refunded'; paid: number; holder: string; email: string }
export const attendees = f.people(8, 'gate-attendees').map((p, i) => ({id: `a${i}`, name: p.name, email: p.email, tier: i % 3 === 0 ? 'VIP' : 'General admission', code: logic.ticketCode('e1', i + 10)}));

/** Seats left per tier: the base stock minus tickets that are not refunded. Buying lowers it, refund or undo restores it. */
export function tiersLeft(e: EventItem, tickets: Ticket[]): Tier[] {
  return e.tiers.map((t) => ({...t, left: Math.max(0, t.left - tickets.filter((k) => k.eventId === e.id && k.tier === t.id && k.status !== 'refunded').length)}));
}

export interface Attendee { id: string; name: string; email: string; tier: string; code: string }
/** Seeded guest list plus every ticket bought for the organizer's event (Night Jazz Harbor). */
export function allAttendees(tickets: Ticket[]): Attendee[] {
  const bought = tickets.filter((t) => t.eventId === 'e1' && t.status !== 'refunded').map((t) => ({id: t.id, name: t.holder, email: t.email, tier: t.tier === 'vip' ? 'VIP' : 'General admission', code: t.code}));
  return [...attendees, ...bought];
}
export const BASE_REVENUE = 4280;
