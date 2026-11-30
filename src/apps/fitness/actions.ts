import type {FitState} from './state';
import type {WType} from './data';

type Set = (p: Partial<FitState>) => void;

/** Adds a 30 minute steady workout today. The toast belongs to `screen` and can undo only this workout. */
export function logWorkout(s: FitState, set: Set, type: WType, screen: string) {
  const id = `w${s.seq + 1}`;
  set({workouts: [{id, type, minutes: 30, intensity: 2, day: 0, hour: 8}, ...s.workouts], seq: s.seq + 1, fabOpen: false, splitOpen: false, toast: {screen, msg: `Logged 30 min ${type.toLowerCase()}`, undo: {id}}});
}
/** Removes the workout of the current toast, and only that one. */
export function undoLog(s: FitState, set: Set) {
  const id = s.toast?.undo?.id;
  set({workouts: id ? s.workouts.filter((w) => w.id !== id) : s.workouts, toast: null});
}
