import {fixtures as f} from '../_shared';

const r = f.rng('lumen-bank');

export interface Transaction {
  id: string;
  merchant: string;
  category: 'Food' | 'Transport' | 'Home' | 'Fun' | 'Income';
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
export const contacts = f.people(6, 'lumen-contacts');

export const spendByCategory = (['Food', 'Transport', 'Home', 'Fun'] as const).map((c) => ({
  label: c,
  value: Math.round(-transactions.filter((t) => t.category === c).reduce((s, t) => s + t.amount, 0)),
}));

export const weeklySpend = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'].map((label, i) => ({label, value: 120 + Math.round(r() * 280) + i * 5}));

export const cards = [
  {id: 'c1', name: 'Everyday debit', last4: '4821', limit: 2000, spent: 640},
  {id: 'c2', name: 'Travel credit', last4: '1175', limit: 5000, spent: 2210},
];
