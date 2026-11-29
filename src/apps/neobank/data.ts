import {fixtures as f} from '../_shared';

const r = f.rng('lumen-bank');

export interface Transaction {
  id: string;
  merchant: string;
  category: 'Food' | 'Transport' | 'Home' | 'Fun' | 'Income' | 'Transfer';
  amount: number;
  day: number;
}

const MERCHANTS: [string, Transaction['category'], number, number][] = [
  ['Cedar Market', 'Food', 8, 64],
  ['Harbor Transit', 'Transport', 2, 24],
  ['Willow Cafe', 'Food', 4, 18],
  ['Atlas Hardware', 'Home', 12, 120],
  ['Ember Cinema', 'Fun', 9, 32],
  ['Juniper Bakery', 'Food', 3, 15],
  ['Summit Fuel', 'Transport', 25, 70],
  ['Orchard Books', 'Fun', 10, 45],
];

export const transactions: Transaction[] = Array.from({length: 24}, (_, i) => {
  if (i % 8 === 7) return {id: `t${i}`, merchant: 'North Works payroll', category: 'Income', amount: f.amount(r, 1800, 2200), day: -i};
  const [merchant, category, lo, hi] = f.pick(r, MERCHANTS);
  return {id: `t${i}`, merchant, category, amount: -f.amount(r, lo, hi), day: -i};
});

export const balance = 4820.36;

/** A payment sent from the Pay section during this session. Undo removes it. */
export interface Payment { id: string; to: string; amount: number; speed: string; note: string | null }
export const SPEED_FEE: Record<string, number> = {standard: 0, instant: 0.5};
export const notifications = [
  {id: 'n1', title: 'Large payment', body: 'A payment above your alert limit cleared today.'},
  {id: 'n2', title: 'Round-ups are on', body: 'Purchases are rounded up into savings.'},
  {id: 'n3', title: 'Card limit', body: 'Travel credit passed 40% of its monthly limit.'},
];
export const contacts = f.people(6, 'lumen-contacts');

export type Range = 'week' | 'month';
const inRange = (t: Transaction, range: Range) => range === 'month' || t.day > -7;

/** Spending per category inside the range (week: the last 7 days; month: everything in the fixture). */
export function spendByCategory(range: Range) {
  return (['Food', 'Transport', 'Home', 'Fun'] as const).map((c) => ({
    label: c,
    value: Math.round(-transactions.filter((t) => t.category === c && inRange(t, range)).reduce((s, t) => s + t.amount, 0)),
  }));
}

/** Bars for the trend chart: week = one bar per day, month = one per 4-day block (6 blocks). */
export function trend(range: Range) {
  const spent = (from: number, to: number) => Math.round(-transactions.filter((t) => t.amount < 0 && t.day <= -from && t.day > -to).reduce((s, t) => s + t.amount, 0));
  if (range === 'week') return Array.from({length: 7}, (_, i) => ({label: f.formatDay(f.daysFromAnchor(-(6 - i))).split(',')[0], value: spent(6 - i, 7 - i)}));
  return Array.from({length: 6}, (_, i) => ({label: `W${i + 1}`, value: spent((5 - i) * 4, (6 - i) * 4)}));
}

export const cards = [
  {id: 'c1', name: 'Everyday debit', last4: '4821', limit: 2000, spent: 640},
  {id: 'c2', name: 'Travel credit', last4: '1175', limit: 5000, spent: 2210},
];
