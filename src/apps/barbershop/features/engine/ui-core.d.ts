/** Types of the CommonJS glue in ui-core.js. */
import type {Dataset, Membership, Appointment} from './generate';
import type {Slot, Hold, Conflict, FeeResult, Policy} from './queries';

export interface BookingStart { nowMs: number; dayKey: string; fellBack: boolean }
export type CardStatus = 'scheduled' | 'confirmed' | 'inService' | 'done' | 'noShow' | 'cancelled';
export interface QuoteItem { serviceId: string; name: string; durationMin: number; priceCents: number; listCents: number; source: string; reason: string; needsBasin: boolean }
export interface Quote { items: QuoteItem[]; totalCents: number; listCents: number; durationMin: number; needsBasin: boolean; depositCents: number; policyVersion: number }
export interface Candidate { membershipId: string; chairId?: string | null; basinId?: string | null; startMs: number; endMs: number }
export interface Overlay { holds: Hold[] }
export interface Band { startMin: number; endMin: number }
export interface Ribbon { dayKey: string; step: number; work: Band[]; busy: Band[]; free: Band[] }
export interface CancelInput { startMs: number; totalCents: number; depositCents?: number; policyVersion: number; customerId: string | null }
export interface CancelPreview { fee: FeeResult; freeUntilMs: number; freeCancelHours: number; policy: Policy }
export interface SingleFlight { run(fn: (release: () => void) => void): boolean }
interface UiCore {
  singleFlight(): SingleFlight;
  claimOffer(read: () => {entryId: string; startMs: number} | null | undefined, offer: {entryId: string; startMs: number}): boolean;
  nextOpenDay(ds: Dataset, fromDay: string, maxDays?: number): string | null;
  bookingStart(ds: Dataset): BookingStart;
  cardStatus(status: string): CardStatus;
  barbersOf(ds: Dataset): Membership[];
  holdOf(c: {membershipId: string; startMs: number; endMs: number}): Hold;
  slotsFor(ds: Dataset, q: {membershipIds: string[]; durationMin: number; dayKey: string; nowMs: number; holds?: Hold[]; needsBasin?: boolean}): Slot[];
  policyAt(ds: Dataset, version: number): Policy;
  quote(ds: Dataset, q: {serviceIds: string[]; membershipId: string; customerId: string | null; startMs: number; club?: {membershipId: string; left: number} | null; nowMs?: number}): Quote;
  confirmCheck(ds: Dataset, cand: Candidate, overlay: Overlay): {ok: boolean; conflicts: Conflict[]};
  cancelPreview(ds: Dataset, appt: CancelInput | Appointment, nowMs: number): CancelPreview;
  ribbon(ds: Dataset, membershipId: string, dayKey: string, overlay?: Overlay): Ribbon;
  snapStart(free: Band[], durationMin: number, step: number, minute: number): number | null;
  queuePosition(ds: Dataset, q: {membershipId: string; startMs: number; endMs: number; createdAtMs: number}): number;
}
declare const uiCore: UiCore;
export default uiCore;
