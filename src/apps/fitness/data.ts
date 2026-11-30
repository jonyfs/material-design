import {fixtures as f} from '../_shared';
import logicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const logic = unwrap<{
  streak(days: number[]): number;
  goalPct(c: number, t: number): number;
  kcal(minutes: number, intensity: number): number;
  weekTotals(w: {type: string; minutes: number}[]): Record<string, number>;
  clampRange(r: [number, number], min: number, max: number, gap: number): [number, number];
}>(logicModule);

export const TYPES = ['Run', 'Ride', 'Yoga', 'Strength', 'Swim'] as const;
export type WType = (typeof TYPES)[number];
export const ICON: Record<WType, string> = {Run: 'directions_run', Ride: 'directions_bike', Yoga: 'self_improvement', Strength: 'fitness_center', Swim: 'pool'};
export const INTENSITY = ['', 'Easy', 'Steady', 'Hard'];

export interface Workout { id: string; type: WType; minutes: number; intensity: 1 | 2 | 3; day: number; hour: number }
const r = f.rng('pulse-track');
export const initialWorkouts: Workout[] = [
  [0, 'Run', 32, 2, 7], [-1, 'Strength', 45, 3, 18], [-2, 'Yoga', 40, 1, 7], [-3, 'Ride', 60, 2, 17], [-5, 'Run', 25, 3, 6],
  [-6, 'Swim', 35, 2, 12], [-8, 'Run', 40, 2, 7], [-9, 'Strength', 50, 3, 19], [-11, 'Ride', 75, 2, 9], [-12, 'Yoga', 30, 1, 20],
].map(([day, type, minutes, intensity, hour], i) => ({id: `w${i + 1}`, day: day as number, type: type as WType, minutes: minutes as number, intensity: intensity as 1 | 2 | 3, hour: hour as number}));

/** Heart-rate samples for a workout detail chart (deterministic). */
export function hrSeries(w: Workout) {
  const rr = f.rng(`hr-${w.id}`);
  const base = 95 + w.intensity * 18;
  return Array.from({length: 8}, (_, i) => Math.round(base + Math.sin(i / 1.5) * 12 + f.int(rr, -4, 4)));
}

export const avgHr = (w: Workout) => { const h = hrSeries(w); return Math.round(h.reduce((a, b) => a + b, 0) / h.length); };

/** Points for the hexbin chart: hour of day (x) against minutes (y). */
export const hexPoints = Array.from({length: 120}, (_, i) => ({x: 5 + Math.round(r() * 16) + (i % 3 === 0 ? 2 : 0), y: 10 + Math.round(r() * 60)}));

export const friends = f.people(6, 'pulse-friends').map((p, i) => ({...p, week: 190 - i * 23 + (i % 2) * 7, city: 'Alderton'}));
export const globals = f.people(6, 'pulse-global').map((p, i) => ({...p, week: 420 - i * 31, city: 'Brookvale'}));
export const challenges = [
  {id: 'c1', name: 'June 150 club', goal: '150 active minutes this week', joined: 4210},
  {id: 'c2', name: 'Stair sprint', goal: 'Climb 40 flights in 7 days', joined: 1280},
  {id: 'c3', name: 'Mindful mornings', goal: 'Five morning sessions', joined: 760},
];
export const feed = [
  {key: 'a', title: `${friends[0].first} finished a 10 km run`, time: 'Today', status: 'done' as const, icon: 'directions_run'},
  {key: 'b', title: `${friends[1].first} joined June 150 club`, time: 'Yesterday', status: 'done' as const, icon: 'group_add'},
  {key: 'c', title: `${friends[2].first} hit a 12 day streak`, time: '2 days ago', status: 'done' as const, icon: 'local_fire_department'},
];
