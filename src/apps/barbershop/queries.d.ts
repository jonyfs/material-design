/** Types of the CommonJS read functions in queries.js. */
import type {Dataset, Appointment, AppointmentItem, Row} from './generate';
import type {ClubStatus, Segment} from './model';

export interface Slot { dayKey: string; startMin: number; startMs: number; endMs: number; membershipId: string; chairId: string; basinId: string | null }
export interface Hold { membershipId: string; startMs: number; endMs: number; expiresAtMs: number }
export interface SlotQuery { membershipId: string; durationMin: number; dayKey: string; bufferMin?: number; needsBasin?: boolean; holds?: Hold[]; nowMs?: number; minLeadMin?: number; excludeId?: string }
export interface Candidate { membershipId: string; chairId?: string | null; basinId?: string | null; startMs: number; endMs: number; excludeId?: string }
export interface Conflict { kind: 'holiday' | 'hours' | 'time_off' | 'barber' | 'chair' | 'basin'; id: string | null }
export interface Policy { version: number; freeCancelHours: number; feeKind: 'fixed' | 'percent'; feeValue: number; depositMaxPercent: number; repeatNoShowCount: number; repeatNoShowDays: number; offerWindowMin: number; shortNoticeWindowMin: number }
export interface FeeResult { outcome: 'free' | 'fee' | 'waived'; feeCents: number; depositKeptCents: number; depositRefundCents: number; reason: string }
export interface FeeInput { policy: Policy; totalCents: number; depositCents: number; startMs: number; kind: 'cancel' | 'no_show'; cancelledAtMs: number; priorNoShows: number; noticeSent: boolean }
export interface Price { priceCents: number; listCents: number; source: 'club' | 'bundle' | 'agreement' | 'rule' | 'barber' | 'list'; ruleId: string | null; reason: string }
export interface Kpis { revenueCents: number; tipsCents: number; feeRevenueCents: number; byStatus: Record<string, number>; bookedMinutes: number; availableMinutes: number; noShowRateBps: number; utilisationBps: number; avgTicketCents: number }
export interface Gap { startMin: number; endMin: number }
export interface AgendaEntry extends Appointment { items: AppointmentItem[]; customerName: string | null }
export interface DayAgenda { dayKey: string; membershipId: string; entries: AgendaEntry[]; gaps: Gap[] }
export interface CommissionLine { appointmentId: string; membershipId: string; baseCents: number; refundedCents: number; rateBps: number; commissionCents: number }
export interface SlotFreed { membershipId: string; startMs: number; endMs: number; sourceAppointmentId?: string; sourceCustomerId?: string | null; origin: string; asOfMs?: number; skipEntryIds?: string[] }
interface Queries {
  index(ds: Dataset): object;
  staticIndex(ds: Dataset): object;
  table(ds: Dataset, key: keyof Dataset): Map<string, Row>;
  workIntervals(ds: Dataset, membershipId: string, dayKey: string): Gap[];
  baseIntervals(ds: Dataset, membershipId: string, dayKey: string): Gap[];
  isOpenDay(ds: Dataset, shopId: string, dayKey: string): boolean;
  isClosedHoliday(ds: Dataset, dayKey: string): boolean;
  availableSlots(ds: Dataset, query: SlotQuery): Slot[];
  findConflicts(ds: Dataset, candidate: Candidate): Conflict[];
  hasConflict(ds: Dataset, candidate: Candidate): boolean;
  cancellationFee(input: FeeInput): FeeResult;
  depositFor(policy: Policy, input: {totalCents: number; requestedCents: number}): number;
  priorNoShows(ds: Dataset, customerId: string, asOfMs: number, days: number): number;
  needsDeposit(ds: Dataset, customerId: string, asOfMs: number, policy: Policy): boolean;
  validatePriceRule(rule: Row): string[];
  resolvePrice(ds: Dataset, input: {serviceId: string; membershipId: string; customerId: string | null; startMs: number; club?: {membershipId: string; left: number} | null}): Price;
  clubStatusAt(membership: {history: {status: ClubStatus; at: number}[]}, ms: number): ClubStatus | null;
  clubCoverage(ds: Dataset, customerId: string, serviceId: string, startMs: number, extraUsed?: number): {membershipId: string; left: number} | null;
  mrr(ds: Dataset, asOfMs: number): {mrrCents: number; atRiskCents: number; activeCount: number; pastDueCount: number};
  churn(ds: Dataset, month: string, tz?: string): {liveAtStart: number; left: number; churnBps: number};
  dunningState(daysPastDue: number): 'past_due' | 'suspended' | 'closed';
  retryDays(maxDays: number): number[];
  pastDue(ds: Dataset, asOfMs: number): {subscription: {status: string; days: number; step: string | null; openCents: number}; clubMembers: number; clubSuspended: number};
  kpis(ds: Dataset, query: {fromDay: string; toDay: string; membershipId?: string}): Kpis;
  SEGMENT_ALIASES: Record<string, Segment>;
  segments(ds: Dataset, asOfMs: number): Record<Segment, string[]>;
  segmentOf(ds: Dataset, customerId: string, asOfMs: number): Segment[];
  campaignAudience(ds: Dataset, query: {segment: Segment; asOfMs: number}): string[];
  findDuplicates(ds: Dataset): string[][];
  lowStock(ds: Dataset): Row[];
  customerHistory(ds: Dataset, customerId: string): {visits: Appointment[]; doneCount: number; noShowCount: number; lifetimeCents: number; lastDoneAt: number | null};
  reconcilePayouts(ds: Dataset): {ok: boolean; problems: string[]; grossCents: number; providerFeeCents: number; platformFeeCents: number; netCents: number; byBeneficiary: {membershipId: string | null; grossCents: number; feeCents: number; netCents: number}[]};
  commissionRate(ds: Dataset, membershipId: string, dayKey: string): number;
  commissionPreview(ds: Dataset, query: {fromDay: string; toDay: string}): {lines: CommissionLine[]; baseCents: number; commissionCents: number; estimate: true};
  reconcileCommission(ds: Dataset, periodId: string): {ok: boolean; problems: string[]};
  matchWaitlist(ds: Dataset, slot: SlotFreed): Row[];
  buildOffer(ds: Dataset, slot: SlotFreed, entryId: string, policy: Policy): Row;
  dayAgenda(ds: Dataset, membershipId: string, dayKey: string): DayAgenda;
  weekAgenda(ds: Dataset, membershipId: string, dayKey: string): {membershipId: string; days: DayAgenda[]};
  monthKey(tz: string, ms: number): string;
}
declare const queries: Queries;
export default queries;
