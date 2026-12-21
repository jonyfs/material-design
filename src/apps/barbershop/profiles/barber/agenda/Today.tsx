import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {countLabel} from '../../../../_shared';
import {useTheme} from '../../../../../theme/ThemeContext';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {useSuite} from '../../../features/suite/suite';
import {Block} from '../../../features/ui/ui';
import {queries, model} from '../../../features/engine/engine';
import session, {type SessionState} from '../session';
import timeline from './timeline';
import {AgendaRow, BlockRow, NowLine} from './Row';
import {timeOf} from '../../../features/ui/fmt';
import type {Row} from '../../../features/engine/generate';

type Item = {kind: 'appt' | 'block'; id: string; startMs: number; endMs: number; status: string; name: string; services: string[]};
export type Act = (type: 'checkIn' | 'noShow', visit: {id: string; status: string}, name: string) => void;

/** Time-off rows of one barber that overlap the local day. Field types are checked here: the dataset row is untyped. */
function blocksOf(rows: Row[], membershipId: string, dayStart: number, dayEnd: number): Item[] {
  const out: Item[] = [];
  for (const t of rows) {
    const { startMs, endMs, reason } = t;
    if (t.membershipId !== membershipId || typeof startMs !== 'number' || typeof endMs !== 'number') continue;
    if (endMs <= dayStart || startMs >= dayEnd) continue;
    out.push({kind: 'block', id: t.id, startMs, endMs, status: 'block', name: typeof reason === 'string' ? reason : 'Time off', services: []});
  }
  return out;
}

/** "Tuesday, June 16" for the shown day, in the shop's zone. */
const longDay = (ms: number, tz: string) => new Intl.DateTimeFormat('en-US', {timeZone: tz, weekday: 'long', month: 'long', day: 'numeric'}).format(ms);

/** The barber's day: visits and time off in start order, the now line between them. Check-in and no-show only on the real current day. */
export function Today({membershipId, dayKey, todayKey, nowMs, tz, session: st, act}: {
  membershipId: string; dayKey: string; todayKey: string; nowMs: number; tz: string; session: SessionState; act: Act;
}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const agenda = React.useMemo(() => queries.dayAgenda(s.ds, membershipId, dayKey), [s.ds, membershipId, dayKey]);
  const dayStart = React.useMemo(() => model.startOfLocalDay(tz, dayKey), [tz, dayKey]);
  const dayEnd = React.useMemo(() => model.endOfLocalDay(tz, dayKey), [tz, dayKey]);
  const blocks = React.useMemo(() => blocksOf(s.ds.timeOff, membershipId, dayStart, dayEnd), [s.ds, membershipId, dayStart, dayEnd]);
  const visits: Item[] = agenda.entries.map((e) => ({kind: 'appt', id: e.id, startMs: e.startMs, endMs: e.endMs, status: e.status, name: e.customerName ?? 'Walk-in', services: e.items.map((i) => i.nameSnapshot)}));
  const rows: Item[] = timeline.merge(visits, blocks);
  const inDay = nowMs >= dayStart && nowMs < dayEnd;
  const withNow = timeline.placeNow(rows, inDay ? nowMs : null);
  const isToday = dayKey === todayKey;
  const heading = isToday ? 'Today' : longDay(dayStart, tz);
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{heading}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${countLabel(agenda.entries.length, 'visit')}, ${blocks.length} time off`}</Text>
      </View>
      {withNow.length === 0 ? (
        <EmptyState headline="No visits on this day" body="Nothing is booked on your chair for this day." icon="event_available" />
      ) : (
        <Block title="Timeline">
          {withNow.map((r) => {
            if (r.kind === 'now') return <NowLine key="now" nowMs={nowMs} tz={tz} />;
            if (r.kind === 'block') return <BlockRow key={`b-${r.id}`} startMs={r.startMs} endMs={r.endMs} reason={r.name} tz={tz} />;
            const visit = {id: r.id, status: r.status};
            return (
              <AgendaRow key={r.id} id={r.id} startMs={r.startMs} endMs={r.endMs} status={session.statusOf(st, visit)} name={r.name} services={r.services} tz={tz}
                canAct={isToday} onCheckIn={() => act('checkIn', visit, r.name)} onNoShow={() => act('noShow', visit, r.name)} />
            );
          })}
        </Block>
      )}
      <Gaps gaps={agenda.gaps} tz={tz} dayKey={dayKey} />
    </ScrollView>
  );
}

/** Free time as plain text, so a sighted or screen-reader user hears the same gaps. */
function Gaps({gaps, tz, dayKey}: {gaps: {startMin: number; endMin: number}[]; tz: string; dayKey: string}) {
  const {colors, typescale} = useTheme();
  if (gaps.length === 0) return null;
  const fmt = (min: number) => timeOf(model.zonedToUtc(tz, dayKey, min), tz);
  return (
    <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Free: ${gaps.map((g) => `${fmt(g.startMin)} to ${fmt(g.endMin)}`).join('; ')}`}</Text>
  );
}
