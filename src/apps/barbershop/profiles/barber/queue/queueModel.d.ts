import type {SessionState} from '../session';

/** A loose dataset row: an id and fields checked where they are read. */
export type LooseRow = {id: string; [field: string]: unknown};
export interface WalkInRow { id: string; name: string; status: 'waiting' | 'served' | 'left' }
export interface Gap { startMs: number; endMs: number }
export interface Offer<T> { startMs: number; endMs: number; entries: T[] }

interface QueueModel {
  walkInRows(state: SessionState): WalkInRow[];
  waitingFor<T extends LooseRow>(entries: T[], membershipId: string, dayKey: string): T[];
  gapOffers<T>(gaps: Gap[], match: (slot: {startMs: number; endMs: number}) => T[]): Offer<T>[];
}
declare const queueModel: QueueModel;
export default queueModel;
