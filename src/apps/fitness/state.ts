import {initialWorkouts, logic, type Workout} from './data';

export interface FitState {
  workouts: Workout[]; metric: 'steps' | 'kcal' | 'min'; stepGoal: number; hr: [number, number]; weekGoal: number;
  filter: string | null; sort: 'new' | 'long'; range: 'week' | 'month'; fabOpen: boolean; splitOpen: boolean;
  restEnd: number | null; joined: string[]; board: 'friends' | 'global'; snack: string | null; lastAdded: string | null; seq: number; unit: 'km' | 'mi';
}
export const initialState: FitState = {
  workouts: initialWorkouts, metric: 'steps', stepGoal: 9000, hr: [120, 160], weekGoal: 150, filter: null, sort: 'new', range: 'week',
  fabOpen: false, splitOpen: false, restEnd: null, joined: ['c1'], board: 'friends', snack: null, lastAdded: null, seq: 100, unit: 'km',
};
export const todayStats = (w: Workout[]) => {
  const t = w.filter((x) => x.day === 0);
  const min = t.reduce((a, x) => a + x.minutes, 0);
  return {min, steps: 5200 + min * 80, kcal: 1380 + t.reduce((a, x) => a + logic.kcal(x.minutes, x.intensity), 0)};
};
