import type {Appointment} from '../generate';

export type SessionAction = {type: 'checkIn' | 'noShow'; id: string; from: string};
export interface UndoStep { id: string; prev: string | undefined }
export interface SessionState { overrides: Record<string, string>; undo: UndoStep[] }
export interface TimelineRow { id: string; startMs: number; endMs: number; status: string }

interface SessionModule {
  initial(): SessionState;
  apply(state: SessionState, action: SessionAction): SessionState;
  undo(state: SessionState): SessionState;
  statusOf(state: SessionState, appointment: {id: string; status: string}): string;
  actionFor(appointment: {id: string; status: string}, state: SessionState, type: SessionAction["type"]): SessionAction;
  timeline(appointments: Pick<Appointment, 'id' | 'startMs' | 'endMs' | 'status'>[], state: SessionState): TimelineRow[];
}
declare const session: SessionModule;
export default session;
