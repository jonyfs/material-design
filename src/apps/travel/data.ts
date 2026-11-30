import {fixtures as f} from '../_shared';
import travelModule from './travel-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const travel = unwrap<typeof travelModule>(travelModule) as unknown as Omit<typeof travelModule, 'refundParts' | 'validateTrip'> & {
  refundParts(parts: number[], pct: number): number[];
  validateTrip(t: {name: string; dest: string; start: string; end: string; travellers: number}): {name?: string; dest?: string; start?: string; end?: string; travellers?: string};
};

export interface Dest { id: string; name: string; region: string; nightly: number; rating: number; blurb: string }
export interface Trip { id: string; destId: string; name: string; start: string; end: string; travellers: number }
export interface Activity { id: string; tripId: string; day: number; time: number; title: string }
export interface Booking { id: string; tripId: string; kind: 'Stay' | 'Rail' | 'Flight'; title: string; parts: number[]; /** Days from the fixed anchor date to check-in. */ inDays: number; status: 'confirmed' | 'cancelled'; refunded: number }
export interface Tx { id: string; label: string; cents: number; cur: 'USD' | 'EUR' }

export const dests: Dest[] = [
  {id: 'd1', name: 'Cedar Hollow', region: 'Northern hills', nightly: 12800, rating: 5, blurb: 'Forest cabins and quiet trails.'},
  {id: 'd2', name: 'Harbor Quay', region: 'Coast', nightly: 16500, rating: 4, blurb: 'Seafood, ferries and old warehouses.'},
  {id: 'd3', name: 'Marlow Bay', region: 'Coast', nightly: 14200, rating: 4, blurb: 'Long beaches and slow mornings.'},
  {id: 'd4', name: 'Summit Row', region: 'Mountains', nightly: 18900, rating: 5, blurb: 'Ski lodges and alpine lakes.'},
  {id: 'd5', name: 'Alderton', region: 'Lowlands', nightly: 9800, rating: 3, blurb: 'Markets, canals and cycling.'},
  {id: 'd6', name: 'Port Ember', region: 'Islands', nightly: 21000, rating: 4, blurb: 'Lagoons and lantern-lit piers.'},
];
export const destOf = (id: string) => dests.find((d) => d.id === id);

export const TAX_BP = 1000;
export const FEE = 1500;
export const RATE_USD_EUR = 920000;
export const RATE_EUR_USD = 1086957;

export const trips: Trip[] = [
  {id: 'tr1', destId: 'd2', name: 'Harbor weekend', start: '2026-07-10', end: '2026-07-13', travellers: 2},
  {id: 'tr2', destId: 'd1', name: 'Cedar retreat', start: '2026-09-02', end: '2026-09-09', travellers: 1},
];
export const activities: Activity[] = [
  {id: 'a1', tripId: 'tr1', day: 1, time: 10 * 60, title: 'Ferry to the old quay'},
  {id: 'a2', tripId: 'tr1', day: 1, time: 17 * 60 + 30, title: 'Dinner by the water'},
  {id: 'a3', tripId: 'tr1', day: 2, time: 9 * 60 + 30, title: 'Warehouse market'},
];
export const bookings: Booking[] = [
  {id: 'b1', tripId: 'tr1', kind: 'Stay', title: 'Harbor Quay loft, 3 nights', parts: [49500, 4950, 4500], inDays: 25, status: 'confirmed', refunded: 0},
  {id: 'b2', tripId: 'tr1', kind: 'Rail', title: 'Rail to Harbor Quay', parts: [8800, 800], inDays: 4, status: 'confirmed', refunded: 0},
  {id: 'b3', tripId: 'tr2', kind: 'Stay', title: 'Cedar Hollow cabin, 7 nights', parts: [89600, 8960, 10500], inDays: 79, status: 'confirmed', refunded: 0},
  {id: 'b4', tripId: 'tr2', kind: 'Flight', title: 'Flight to Cedar Hollow', parts: [31000, 4200], inDays: 1, status: 'confirmed', refunded: 0},
];

export interface TravelState {
  trips: Trip[]; activities: Activity[]; bookings: Booking[]; wallet: {USD: number; EUR: number}; tx: Tx[]; cards: string[];
  seq: {trip: number; act: number; tx: number; undo: number};
  q: string; itTrip: string; fabOpen: boolean; tip: boolean;
  actUndo: {act: Activity; index: number; n: number} | null;
  cancelUndo: {bookingId: string; refund: number; n: number} | null;
  convertUndo: {from: 'USD' | 'EUR'; to: 'USD' | 'EUR'; paid: number; got: number; n: number} | null;
}
export const initialState: TravelState = {
  trips, activities, bookings, wallet: {USD: 250000, EUR: 80000}, cards: ['4242'], seq: {trip: trips.length, act: activities.length, tx: 2, undo: 0},
  tx: [{id: 'x1', label: 'Top up', cents: 300000, cur: 'USD'}, {id: 'x2', label: 'Rail pass', cents: -49500, cur: 'USD'}],
  q: '', itTrip: 'tr1', fabOpen: false, tip: false, actUndo: null, cancelUndo: null, convertUndo: null,
};

export const usd = (c: number) => f.money(c / 100).replace(/\.00$/, '');
export const cur = (c: number, k: 'USD' | 'EUR') => (k === 'USD' ? f.money(c / 100) : f.money(c / 100, '€'));
export const total = (b: Booking) => b.parts.reduce((a, c2) => a + c2, 0);
export const SLOT_TIMES = Array.from({length: 32}, (_, i) => 6 * 60 + i * 30);
