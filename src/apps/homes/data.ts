import {fixtures as f} from '../_shared';
import homesModule from './homes-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export interface Listing {
  id: string; title: string; address: string; type: 'House' | 'Condo' | 'Townhouse'; price: number; beds: number; baths: number; sqft: number;
  year: number; hoa: number; features: string[]; rating: number;
}
export interface Tour { id: string; listingId: string; day: number; start: number; minutes: number; rating: number }
type Amort = {payment: number; totalPaid: number; totalInterest: number; schedule: {month: number; payment: number; interest: number; principal: number; balance: number}[]} | null;
type Filter = {type?: string; price?: [number, number]; minBeds?: number; features?: string[]};
/** The pure core with its types spelled out (the module is plain JavaScript). */
export const homes = unwrap<typeof homesModule>(homesModule) as unknown as Omit<typeof homesModule, 'filterListings' | 'sortListings' | 'tourConflict' | 'amortize' | 'monthlyPayment' | 'balanceAfter'> & {
  filterListings(l: Listing[], f: Filter): Listing[];
  sortListings(l: Listing[], key: string): Listing[];
  tourConflict(t: {id: string; day: number; start: number; minutes: number}[], s: {day: number; start: number; minutes: number}, ignore?: string): boolean;
  amortize(p: number, r: number, y: number): Amort;
  monthlyPayment(p: number, r: number, y: number): number | null;
  balanceAfter(p: number, r: number, y: number, m: number): number | null;
};

const FEATS = ['Garage', 'Garden', 'Pool', 'Pets ok', 'Fireplace'];
const NAMES = ['Maple bungalow', 'Harbor loft', 'Cedar townhouse', 'Willow cottage', 'Summit flat', 'Orchard house', 'Atlas studio', 'Juniper terrace', 'Ember row house', 'Linden villa'];
const r = f.rng('home-finder');
export const listings: Listing[] = NAMES.map((title, i) => {
  const type: Listing['type'] = title.includes('loft') || title.includes('flat') || title.includes('studio') ? 'Condo' : title.includes('town') || title.includes('row') || title.includes('terrace') ? 'Townhouse' : 'House';
  const beds = type === 'Condo' ? f.int(r, 1, 2) : f.int(r, 2, 5);
  const sqft = beds * 450 + f.int(r, 200, 700);
  return {
    id: `h${i + 1}`, title, address: f.address(`home-${i}`).full, type, price: (Math.round(sqft * f.int(r, 210, 330) / 1000) * 1000) * 100, beds, baths: Math.max(1, beds - f.int(r, 0, 1)), sqft,
    year: f.int(r, 1962, 2022), hoa: type === 'House' ? 0 : f.int(r, 18, 65) * 1000, features: FEATS.filter((_, k) => (i + k) % 3 === 0 || k === i % 5).slice(0, 3), rating: f.int(r, 3, 5),
  };
});
export const TYPES = ['House', 'Condo', 'Townhouse'];
export const ALL_FEATURES = FEATS;
export const listingOf = (id: string | null) => listings.find((l) => l.id === id) ?? null;
export const PRICE_MIN = 100000, PRICE_MAX = 1000000;
export const dayLabel = (d: number) => f.formatDay(f.daysFromAnchor(d));

export interface HomesState {
  saved: string[]; current: string | null; compare: string[];
  type: string; price: [number, number]; minBeds: number; features: string[]; sort: string; sheet: boolean; view: string;
  tours: Tour[]; seq: {tour: number; undo: number}; applied: Record<string, boolean>; tip: boolean;
  saveUndo: {id: string; index: number; n: number; scope: string} | null; tourUndo: {tour: Tour; index: number; n: number} | null;
  mort: {price: string; down: number; rate: number; years: number};
}
export const initialState: HomesState = {
  saved: ['h2', 'h4'], current: null, compare: [], type: '', price: [PRICE_MIN, PRICE_MAX], minBeds: 0, features: [], sort: 'price-asc', sheet: false, view: 'list',
  tours: [{id: 'tour1', listingId: 'h2', day: 2, start: 10 * 60, minutes: 30, rating: 0}, {id: 'tour2', listingId: 'h4', day: -3, start: 14 * 60, minutes: 30, rating: 0}],
  seq: {tour: 2, undo: 0}, applied: {}, tip: false, saveUndo: null, tourUndo: null,
  mort: {price: '450000', down: 20, rate: 6.5, years: 30},
};
