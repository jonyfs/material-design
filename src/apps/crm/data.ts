import {fixtures as f} from '../_shared';
import crmModule from './crm-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
const raw = unwrap<typeof crmModule>(crmModule);
type Q = {stage?: string; owner?: string; query?: string};
/** The pure core with its Deal types spelled out (the module is plain JavaScript). */
export const crm = raw as unknown as Omit<typeof crmModule, 'filterDeals' | 'sortDeals' | 'paginate'> & {
  filterDeals(deals: Deal[], q: Q): Deal[];
  sortDeals(deals: Deal[], key: string, dir?: string): Deal[];
  paginate<T>(items: T[], page: number, size: number): {items: T[]; page: number; pageCount: number; from: number; to: number};
};

export type Stage = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export interface Deal {
  id: string; name: string; company: string; contactId: string; stage: Stage; amount: number;
  /** Expected close, in days from the fixed anchor date. */
  close: number; owner: string; sourceTeam: string; ownerTeam: string;
}
export interface Contact { id: string; name: string; first: string; email: string; company: string; role: string; zip: string; starred: boolean }
export interface Task { id: string; title: string; due: number; done: boolean; dealId: string | null }

export const TEAMS = ['SMB', 'Mid-market', 'Enterprise', 'Partners'];
export const OWNERS = f.people(4, 'deal-owners').map((p) => p.name);
const ROLES = ['Head of operations', 'Finance lead', 'Buyer', 'IT manager', 'Founder', 'Office manager'];
const KINDS = ['renewal', 'expansion', 'rollout', 'pilot', 'upgrade'];

const names = new Set<string>();
export const COMPANIES: string[] = [];
for (let i = 0; COMPANIES.length < 8 && i < 60; i++) {
  const c = f.company(`crm-${i}`).name;
  if (!names.has(c)) { names.add(c); COMPANIES.push(c); }
}

const r = f.rng('deal-desk');
export const contacts: Contact[] = f.people(14, 'crm-contacts').map((p, i) => ({
  id: p.id, name: p.name, first: p.first, email: p.email, company: COMPANIES[i % COMPANIES.length], role: f.pick(r, ROLES),
  zip: String(10000 + f.int(r, 0, 89999)), starred: i % 5 === 0,
}));

const STAGE_PLAN: Stage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost', 'lead', 'qualified', 'proposal', 'negotiation', 'won', 'lead', 'qualified', 'proposal', 'negotiation', 'lost', 'lead', 'qualified'];
export const deals: Deal[] = STAGE_PLAN.map((stage, i) => {
  const contact = contacts[i % contacts.length];
  return {
    id: `d${i + 1}`, name: `${contact.company} ${f.pick(r, KINDS)}`, company: contact.company, contactId: contact.id, stage,
    amount: Math.round(f.amount(r, 4, 96)) * 100000, close: f.int(r, -20, 60),
    owner: OWNERS[i % OWNERS.length], sourceTeam: f.pick(r, TEAMS), ownerTeam: TEAMS[(i + 1) % TEAMS.length],
  };
});

export const tasks: Task[] = [
  {id: 't1', title: 'Send revised quote', due: -2, done: false, dealId: 'd3'},
  {id: 't2', title: 'Book a kickoff call', due: 0, done: false, dealId: 'd5'},
  {id: 't3', title: 'Share security questionnaire', due: 1, done: false, dealId: 'd4'},
  {id: 't4', title: 'Follow up on pricing question', due: 3, done: false, dealId: 'd9'},
  {id: 't5', title: 'Prepare quarterly review deck', due: 6, done: false, dealId: null},
  {id: 't6', title: 'Log call notes', due: -1, done: true, dealId: 'd2'},
];

export const STAGE_LABEL = crm.LABEL as Record<Stage, string>;
export const STAGE_ICON: Record<Stage, string> = {lead: 'flag', qualified: 'verified', proposal: 'description', negotiation: 'handshake', won: 'emoji_events', lost: 'block'};
export const closeLabel = (d: number) => f.formatDay(f.daysFromAnchor(d));
/** Amounts are integer cents; format only for display. */
export const money0 = (v: number) => f.money(v / 100).replace(/\.00$/, '');

export interface CrmState {
  deals: Deal[]; contacts: Contact[]; tasks: Task[];
  /** Stage move that created the visible snackbar; Undo reverts exactly this move. */
  /** Monotonic id counters: ids are never reused. */
  seq: {contact: number; deal: number};
  moveUndo: {dealId: string; from: Stage; to: Stage; seq: number; scope: string} | null; moveSeq: number;
  stageTab: string;
  contactQuery: string; contactPage: number; contactCompany: string;
  dealQuery: string; dealSort: string; dealOwner: string;
  reportTab: string;
  taskTitle: string; taskDeal: string; taskError: string; taskUndo: {task: Task; index: number} | null; taskSeq: number;
}
export const initialState: CrmState = {
  deals, contacts, tasks, seq: {contact: contacts.length, deal: deals.length}, moveUndo: null, moveSeq: 0, stageTab: 'lead',
  contactQuery: '', contactPage: 1, contactCompany: '', dealQuery: '', dealSort: 'amount-desc', dealOwner: '', reportTab: 'overview',
  taskTitle: '', taskDeal: '', taskError: '', taskUndo: null, taskSeq: tasks.length,
};
