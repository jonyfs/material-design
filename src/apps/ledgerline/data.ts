import {fixtures} from '../_shared';

export const STAGES = ['Lead', 'Qualified', 'Quote sent', 'Negotiation', 'Won'];
export interface Lead { id: string; name: string; contact: string; value: number; stage: number }
/** Fictional sales leads (company names from the shared fixtures). Values are cents. */
export const LEADS: Lead[] = Array.from({length: 10}, (_, i) => {
  const r = fixtures.rng(`ledgerline:lead:${i}`);
  return {id: `LD-${1001 + i}`, name: fixtures.company(`lead:${i}`).name.replace(/ Supply$/, ' Trading'), contact: fixtures.person(`lead-contact:${i}`).name, value: fixtures.int(r, 8, 90) * 100000, stage: fixtures.int(r, 0, 3)};
});
export interface Employee { id: string; name: string; role: string; skills: number[]; hours: number[] }
export const SKILLS = ['Picking', 'Forklift', 'Sales', 'Accounts', 'Support'];
export const ROLES = ['Sales lead', 'Warehouse lead', 'Accountant', 'Buyer', 'Support agent', 'Administrator'];
export const EMPLOYEES: Employee[] = ROLES.map((role, i) => {
  const r = fixtures.rng(`ledgerline:emp:${i}`);
  return {id: `EM-${1001 + i}`, name: fixtures.person(`emp:${i}`).name, role, skills: SKILLS.map(() => fixtures.int(r, 2, 10)), hours: Array.from({length: 5}, () => fixtures.int(r, 6, 9))};
});
export const PERMS = ['View finance', 'Approve invoices', 'Adjust stock', 'Post journals', 'Manage users', 'Close the month'];
export const DEFAULT_PERMS: Record<string, boolean[]> = {
  'Sales lead': [true, false, false, false, false, false],
  'Warehouse lead': [false, false, true, false, false, false],
  Accountant: [true, true, false, true, false, true],
  Buyer: [false, false, true, false, false, false],
  'Support agent': [true, false, false, false, false, false],
  Administrator: [true, true, true, true, true, true],
};
export const INTEGRATIONS = [
  {key: 'bank', name: 'Bank feed', note: 'Daily statements, simulated'},
  {key: 'tax', name: 'Sales tax service', note: 'Rates by region, simulated'},
  {key: 'ship', name: 'Carrier labels', note: 'Print labels, simulated'},
  {key: 'pay', name: 'Card payments', note: 'Collect online, simulated'},
];

/** Fictional demo access shown on the sign-in screen. Not a real credential: nothing is checked on a server or stored. */
export const DEMO_ACCESS = {email: 'demo@harborpine.example.com', phrase: 'Ledger!2026', code: '424242', zip: '94105'};
