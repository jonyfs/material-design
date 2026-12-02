import type {Dataset} from '../../features/engine/generate';

export type OwnerSegment = 'new' | 'loyal' | 'at_risk' | 'lost' | 'high_value';
export interface SegmentRow { id: string; name: string; visits: number; lastMs: number | null; lifetimeCents: number }
export interface ReviewSummary { total: number; counts: number[]; average: number }
export interface ReviewRow { id: string; rating: number; comment: string; publicName: string; createdAt: number; privateNote: string | null }

interface OwnerModel {
  SEGMENTS: OwnerSegment[];
  pulse(ds: Dataset, nowMs: number): {window: {fromDay: string; toDay: string}; kpis: import('../../features/engine/queries').Kpis; mrr: {mrrCents: number; atRiskCents: number; activeCount: number; pastDueCount: number}; pastDue: ReturnType<import('../../features/engine/queries').pastDue>};
  segmentCounts(ds: Dataset, nowMs: number): Record<OwnerSegment, number>;
  segmentRows(ds: Dataset, segment: OwnerSegment, nowMs: number): SegmentRow[];
  payoutSummary(ds: Dataset): ReturnType<import('../../features/engine/queries').reconcilePayouts>;
  commissionRows(ds: Dataset, window: {fromDay: string; toDay: string}): {estimate: true; baseCents: number; commissionCents: number; lines: (import('../../features/engine/queries').CommissionLine & {barber: string})[]};
  reviewSummary(ds: Dataset): ReviewSummary;
  reviews(ds: Dataset): ReviewRow[];
  rateLabel(bps: number | null | undefined): string;
  commissionByBarber(ds: Dataset, window: {fromDay: string; toDay: string}): {estimate: true; rows: {membershipId: string; barber: string; count: number; baseCents: number; commissionCents: number; rateBps: number | null}[]};
  studioSummary(ds: Dataset): {shop: Dataset['shops'][number]; plan: string; team: {id: string; name: string; roles: string[]; status: string}[]; services: {id: string; name: string; durationMin: number; priceCents: number}[]; clubPlans: {id: string; name: string; priceCents: number}[]; policy: Record<string, unknown> | null};
}
declare const ownerModel: OwnerModel;
export default ownerModel;
