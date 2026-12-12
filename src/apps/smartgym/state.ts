import {initialClasses, type GymClass} from './data';

export interface SetLog {weightKg: number; reps: number}

export interface GymState {
  checkedIn: boolean;
  /** Sessions this week; the goal is a fixed sample number. */
  sessionsThisWeek: number;
  sessionGoal: number;
  /** Logged sets per exercise id, oldest first. */
  logs: Record<string, SetLog[]>;
  /** Result of the last simulated set on the exercise screen: reps counted from the motion signal. */
  lastTracked: {exerciseId: string; reps: number} | null;
  classes: GymClass[];
  liked: string[];
  /** Segment on the Train screen. */
  group: string;
}

export const initialState: GymState = {
  checkedIn: false,
  sessionsThisWeek: 3,
  sessionGoal: 5,
  logs: {
    bench: [{weightKg: 60, reps: 10}, {weightKg: 60, reps: 9}],
    squat: [{weightKg: 90, reps: 8}],
    row: [{weightKg: 50, reps: 5}],
  },
  lastTracked: null,
  classes: initialClasses,
  liked: [],
  group: 'All',
};
