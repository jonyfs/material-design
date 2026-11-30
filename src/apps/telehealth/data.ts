import {fixtures as f} from '../_shared';
import logicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const logic = unwrap<{
  daySlots(day: string, staffId: string, booked: string[]): {start: string; available: boolean}[];
  validateIntake(v: {reason: string; consent: boolean}): {reason?: string; consent?: string};
  canCancel(start: string, now: string): boolean;
  visitMinutes(s: {minutes: number}[]): number;
}>(logicModule);

/** "Now" for the demo: the fixed anchor of every app. */
export const NOW = f.ANCHOR.toISOString();
export const isoDay = (n: number) => f.daysFromAnchor(n).toISOString().slice(0, 10);

const team = f.people(4, 'clinic-link-team');
const roles = ['General practice', 'Nutrition', 'Physiotherapy', 'Mental wellbeing'];
export const clinicians = team.map((p, i) => ({id: `dr-${i + 1}`, name: p.name, role: roles[i], initials: p.initials}));
export const patient = f.person('clinic-link-patient');

export const services = [
  {id: 'general', name: 'General consultation', minutes: 30, price: 40, description: 'Video visit for everyday concerns'},
  {id: 'review', name: 'Results review', minutes: 20, price: 25, description: 'Walk through recent lab results'},
  {id: 'nutrition', name: 'Nutrition plan', minutes: 30, price: 35, description: 'Meal planning and goals'},
  {id: 'physio', name: 'Movement check', minutes: 30, price: 45, description: 'Posture and mobility guidance'},
];

export interface Visit {
  id: string; start: string; staffId: string; serviceIds: string[]; reason: string;
  status: 'scheduled' | 'confirmed' | 'done' | 'cancelled'; signed?: boolean; files?: number;
}
export const initialVisits: Visit[] = [
  {id: 'v1', start: `${isoDay(1)}T10:00:00.000Z`, staffId: 'dr-1', serviceIds: ['general'], reason: 'Follow up on my yearly checkup', status: 'confirmed'},
  {id: 'v2', start: `${isoDay(6)}T14:30:00.000Z`, staffId: 'dr-2', serviceIds: ['nutrition'], reason: 'Plan meals for training season', status: 'scheduled'},
  {id: 'v3', start: `${isoDay(-9)}T11:00:00.000Z`, staffId: 'dr-1', serviceIds: ['general'], reason: 'Seasonal allergies', status: 'done'},
  {id: 'v4', start: `${isoDay(-30)}T15:00:00.000Z`, staffId: 'dr-3', serviceIds: ['physio'], reason: 'Desk posture', status: 'done'},
  {id: 'v5', start: `${isoDay(-52)}T09:30:00.000Z`, staffId: 'dr-4', serviceIds: ['review'], reason: 'Sleep routine', status: 'done'},
];

export const wellness = {axes: ['Sleep', 'Energy', 'Mood', 'Activity', 'Nutrition'], now: [7, 6, 8, 5, 6], last: [6, 6, 7, 4, 5]};

export const records = [
  {key: 'labs', title: 'Lab results', supporting: '3 reports', items: [
    {id: 'r1', name: 'Blood panel (demo)', date: -20, detail: 'All demo values inside the example range.'},
    {id: 'r2', name: 'Vitamin check (demo)', date: -64, detail: 'Demo value slightly under the example range.'},
    {id: 'r3', name: 'Lipid panel (demo)', date: -120, detail: 'Demo values inside the example range.'}]},
  {key: 'vacc', title: 'Immunizations', supporting: '2 records', items: [
    {id: 'r4', name: 'Seasonal booster (demo)', date: -200, detail: 'Administered at the demo clinic.'},
    {id: 'r5', name: 'Routine vaccine (demo)', date: -600, detail: 'Administered at the demo clinic.'}]},
  {key: 'meds', title: 'Medications', supporting: '1 active', items: [
    {id: 'r6', name: 'Example supplement (demo)', date: -40, detail: 'Placeholder entry. Not a prescription.'}]},
];

export interface Msg { from: 'me' | 'them'; text: string }
export interface Thread { id: string; staffId: string; unread: number; messages: Msg[] }
export const initialThreads: Thread[] = [
  {id: 't1', staffId: 'dr-1', unread: 1, messages: [{from: 'them', text: 'Your demo lab results are ready to review in Records.'}]},
  {id: 't2', staffId: 'dr-2', unread: 0, messages: [{from: 'me', text: 'Can we move our session to the afternoon?'}, {from: 'them', text: 'Yes, the 14:30 slot is yours.'}]},
  {id: 't3', staffId: 'dr-3', unread: 0, messages: [{from: 'them', text: 'Try the three demo stretches twice a day.'}]},
];

export const staffName = (id: string) => clinicians.find((c) => c.id === id)?.name ?? 'Care team';
export const serviceNames = (ids: string[]) => ids.map((i) => services.find((s) => s.id === i)?.name ?? i);
