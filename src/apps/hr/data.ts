import {fixtures as f} from '../_shared';
import hrModule from './hr-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
type Ivw = {id: string; interviewerId: string; day: number; start: number; minutes: number};
type Slot = {interviewerId: string; day: number; start: number; minutes: number};
/** The pure core with its list types spelled out (the module is plain JavaScript). */
export const hr = unwrap<typeof hrModule>(hrModule) as unknown as Omit<typeof hrModule, 'hasConflict' | 'stageCounts' | 'validateCandidate'> & {
  hasConflict(list: Ivw[], slot: Slot, ignoreId?: string): boolean;
  stageCounts(c: {stage: string}[]): Record<Stage, number>;
  validateCandidate(c: {name: string; email: string; jobId: string}): {name?: string; email?: string; jobId?: string};
};

export type Stage = 'applied' | 'screen' | 'interview' | 'offer' | 'hired' | 'rejected';
export interface Job { id: string; title: string; dept: string; range: [number, number]; opened: number }
export interface Candidate {
  id: string; name: string; email: string; jobId: string; stage: Stage; skills: string[]; expected: number; applied: number;
  ratings: {skills: number; communication: number; culture: number}; resume: string | null; offer: number | null;
}
export interface Interview { id: string; candidateId: string; interviewerId: string; day: number; start: number; minutes: number }
export interface Person { id: string; name: string; dept: string; role: string; status: 'Active' | 'Invited' }

export const STAGE_LABEL = hr.LABEL as Record<Stage, string>;
export const DEPTS = ['Engineering', 'Design', 'Sales', 'Support'];
export const SKILLS = ['React', 'Typescript', 'Figma', 'Research', 'Negotiation', 'Writing', 'SQL', 'Empathy'];
export const money0 = (v: number) => f.money(v).replace(/\.00$/, '');

export const JOBS: Job[] = [
  {id: 'j1', title: 'Frontend engineer', dept: 'Engineering', range: [90000, 120000], opened: -40},
  {id: 'j2', title: 'Product designer', dept: 'Design', range: [80000, 105000], opened: -28},
  {id: 'j3', title: 'Account executive', dept: 'Sales', range: [70000, 95000], opened: -21},
  {id: 'j4', title: 'Support specialist', dept: 'Support', range: [48000, 62000], opened: -12},
  {id: 'j5', title: 'Data analyst', dept: 'Engineering', range: [85000, 110000], opened: -6},
];

export const STAFF = f.people(4, 'hr-staff').map((p, i) => ({id: `s${i + 1}`, name: p.name, role: ['Engineering manager', 'Design lead', 'Sales director', 'Support lead'][i]}));

const r = f.rng('talent-loop');
const PLAN: Stage[] = ['applied', 'screen', 'interview', 'offer', 'hired', 'applied', 'interview', 'screen', 'offer', 'interview', 'applied', 'rejected'];
export const candidates: Candidate[] = f.people(12, 'hr-candidates').map((p, i) => {
  const job = JOBS[i % JOBS.length];
  const rate = () => (i % 4 === 0 ? 0 : f.int(r, 2, 5));
  return {
    id: `c${i + 1}`, name: p.name, email: p.email, jobId: job.id, stage: PLAN[i],
    skills: [SKILLS[i % SKILLS.length], SKILLS[(i + 3) % SKILLS.length]], expected: Math.round(f.amount(r, job.range[0] - 5000, job.range[1] + 5000) / 500) * 500,
    applied: -f.int(r, 5, 35), ratings: {skills: rate(), communication: rate(), culture: rate()}, resume: i % 3 === 0 ? null : `${p.last}-resume.pdf`,
    offer: PLAN[i] === 'offer' || PLAN[i] === 'hired' ? job.range[0] + 5000 : null,
  };
});

export const interviews: Interview[] = [
  {id: 'i1', candidateId: 'c3', interviewerId: 's1', day: 1, start: 10 * 60, minutes: 60},
  {id: 'i2', candidateId: 'c7', interviewerId: 's2', day: 1, start: 14 * 60 + 30, minutes: 45},
  {id: 'i3', candidateId: 'c10', interviewerId: 's1', day: 3, start: 9 * 60, minutes: 60},
  {id: 'i4', candidateId: 'c2', interviewerId: 's3', day: 4, start: 16 * 60 + 30, minutes: 30},
];

export const people: Person[] = f.people(8, 'hr-people').map((p, i) => ({id: `p${i + 1}`, name: p.name, dept: DEPTS[i % 4], role: ['Engineer', 'Designer', 'Account manager', 'Support agent'][i % 4], status: 'Active'}));

/** Past hires (days from application to start) per department, before this session. */
export const HISTORY: Record<string, number[]> = {
  Engineering: [34, 41, 38, 52, 29, 45, 60, 36], Design: [28, 33, 31, 47, 25, 39], Sales: [21, 26, 30, 19, 35, 24, 28], Support: [14, 18, 12, 20, 16, 22],
};

export interface HrState {
  candidates: Candidate[]; interviews: Interview[]; people: Person[];
  /** Monotonic counters: ids are never reused, even after Undo restores something. */
  seq: {cand: number; intv: number; person: number; undo: number};
  fJob: string; fSkills: string[]; fMin: number;
  rejectUndo: {id: string; from: Stage; n: number} | null;
  cancelUndo: {interview: Interview; index: number; n: number} | null;
  interviewTab: string; peopleDept: string;
}
export const initialState: HrState = {
  candidates, interviews, people, seq: {cand: candidates.length, intv: interviews.length, person: people.length, undo: 0},
  fJob: '', fSkills: [], fMin: 0, rejectUndo: null, cancelUndo: null, interviewTab: 'upcoming', peopleDept: '',
};

export const dayLabel = (d: number) => f.formatDay(f.daysFromAnchor(d));
export const jobOf = (id: string) => JOBS.find((j) => j.id === id)!;
