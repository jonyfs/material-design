import type {SessionAction, SessionState} from '../barber/session';
import type {Line} from './frontDeskModel';

export type PaymentAction = {type: 'pay'; id: string; totalCents: number; lines: Line[]};
export type FrontAction = SessionAction | PaymentAction;
export interface PaymentRecord { totalCents: number; lines: Line[] }
export interface FrontState extends SessionState { payments: Record<string, PaymentRecord> }

interface FrontSession {
  initial(): FrontState;
  apply(state: FrontState, action: FrontAction): FrontState;
  undo(state: FrontState): FrontState;
  statusOf(state: SessionState, appointment: {id: string; status: string}): string;
  actionFor(appointment: {id: string; status: string}, state: SessionState, type: 'checkIn' | 'noShow'): SessionAction;
  cleanName(raw: unknown): string | null;
}
declare const session: FrontSession;
export default session;
