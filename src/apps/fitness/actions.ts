import type {FitState} from './state';
import type {WType} from './data';

type Set = (p: Partial<FitState>) => void;

/** Adds a 30 minute steady workout today and offers undo. */
export function logWorkout(s: FitState, set: Set, type: WType) {
  const id = `w${s.seq + 1}`;
  set({workouts: [{id, type, minutes: 30, intensity: 2, day: 0, hour: 8}, ...s.workouts], seq: s.seq + 1, lastAdded: id, snack: `Logged 30 min ${type.toLowerCase()}`, fabOpen: false, splitOpen: false});
}
export function undoLog(s: FitState, set: Set) {
  set({workouts: s.workouts.filter((w) => w.id !== s.lastAdded), lastAdded: null, snack: null});
}
