/** Types of the CommonJS model in frontDeskModel.js. */
import type {SessionState} from '../barber/session';

export type Tender = 'cash' | 'card' | 'instant';
export interface Line { method: Tender; cents: number }
export interface Checkout { subtotalCents: number; tipCents: number; totalCents: number }
export interface FloorGroups<T> { arriving: T[]; inChair: T[]; finished: T[] }

interface FrontDeskModel {
  checkoutFor(items: {priceCentsSnapshot: number}[], tipBps: number): Checkout;
  splitLines(totalCents: number, method: 'cash' | 'card' | 'split'): Line[];
  linesValid(totalCents: number, lines: Line[]): boolean;
  waitEstimateMin(waitingAhead: number, avgMin: number, barbers: number): number;
  searchClients<T extends {firstName: string; lastName: string}>(customers: T[], query: string): T[];
  floorGroups<T extends {id: string; status: string; startMs: number}>(visits: T[], state: SessionState, nowMs: number): FloorGroups<T>;
}
declare const model: FrontDeskModel;
export default model;
