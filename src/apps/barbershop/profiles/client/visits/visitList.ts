import React from 'react';
import {useAppState} from '../../../../_shared';
import type {Appointment} from '../../../features/engine/generate';
import {ui, model} from '../../../features/engine/engine';
import {useSuite} from '../../../features/suite/suite';
import type {SessionBooking, ClientState} from '../state';

/** A visit of the client, from the dataset or made in this session. `items` is set for session visits only. */
export type Visit = Appointment & {session?: SessionBooking};

const asVisit = (b: SessionBooking, shopId: string): Visit => ({
  id: b.id, shopId, customerId: b.customerId, walkInName: null, membershipId: b.membershipId, chairId: b.chairId, basinId: null, startMs: b.startMs, endMs: b.endMs,
  dayKey: '', status: 'confirmed', noShowKind: null, origin: 'online', bookedAt: 0, arrivedAt: null, startedAt: null, finishedAt: null, cancelledAt: null, seriesId: null,
  totalCents: b.totalCents, depositCents: b.depositCents, depositStatus: b.depositCents ? 'held' : 'none', discountReason: b.discountReason, policyVersion: b.policyVersion, session: b,
});

/** All visits of the client (dataset plus session), newest first, with cancelled ones marked by the overlay. */
export function useVisits() {
  const s = useSuite();
  const [mine] = useAppState<ClientState, SessionBooking[]>((x) => x.mine);
  const [cancelled] = useAppState<ClientState, string[]>((x) => x.cancelled);
  return React.useMemo(() => {
    const all: Visit[] = [...mine.map((b) => asVisit(b, s.ds.shops[0].id)), ...s.client.visits];
    all.sort((a, b) => b.startMs - a.startMs);
    const live = all.filter((v) => !cancelled.includes(v.id));
    return {
      all,
      upcoming: live.filter((v) => v.startMs >= s.ds.meta.nowMs && (v.status === 'confirmed' || v.status === 'proposed')).sort((a, b) => a.startMs - b.startMs),
      past: all.filter((v) => v.startMs < s.ds.meta.nowMs),
      cancelled,
    };
  }, [mine, cancelled, s.client.visits, s.ds]);
}

/** The status to show: a visit that is on the books but running right now (demo clock) is in the chair. */
export function liveStatus(v: Visit, nowMs: number, cancelled: boolean): string {
  if (cancelled) return 'cancelled';
  if (v.status === 'confirmed' && nowMs >= v.startMs && nowMs < v.endMs) return 'in_service';
  return v.status;
}

export const holdsOf = (mine: SessionBooking[], cancelled: string[], rivals: {membershipId: string; startMs: number; endMs: number; expiresAtMs: number}[]) =>
  [...mine.filter((b) => !cancelled.includes(b.id)).map((b) => ui.holdOf(b)), ...rivals];

export const minuteOf = (tz: string, ms: number) => model.localParts(tz, ms).minuteOfDay;
