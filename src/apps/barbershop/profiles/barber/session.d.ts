import type {Appointment} from '../../features/engine/generate';

export type SessionAction =
  | {type: 'checkIn' | 'noShow'; id: string; from: string}
  | {type: 'walkIn'; name: string}
  | {type: 'serve' | 'leave'; id: string};
export type UndoStep = {id: string; prev?: string | undefined; kind?: 'walkIn' | 'queue' | 'payment'};
export interface WalkIn { id: string; name: string }
export interface SessionState { overrides: Record<string, string>; undo: UndoStep[]; walkIns: WalkIn[]; queue: Record<string, 'served' | 'left'> }
export interface TimelineRow { id: string; startMs: number; endMs: number; status: string }

interface SessionModule {
  initial(): SessionState;
  apply(state: SessionState, action: SessionAction): SessionState;
  undo(state: SessionState): SessionState;
  statusOf(state: SessionState, appointment: {id: string; status: string}): string;
  actionFor(appointment: {id: string; status: string}, state: SessionState, type: 'checkIn' | 'noShow'): SessionAction;
  timeline(appointments: Pick<Appointment, 'id' | 'startMs' | 'endMs' | 'status'>[], state: SessionState): TimelineRow[];
  cleanName(raw: unknown): string | null;
}
declare const session: SessionModule;
export default session;
