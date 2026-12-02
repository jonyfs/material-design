import React from 'react';
import {View, Text, ScrollView} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {EmptyState} from '../../../components/collections/EmptyState';
import {useSuite} from '../suite';
import {Block} from '../ui';
import {queries, model} from '../engine';
import session, {type SessionAction, type SessionState} from './session';
import timeline from './timeline';
import {AgendaRow, BlockRow, NowLine} from './Row';
import {timeOf} from '../fmt';
import type {Row} from '../generate';

type Item = {kind: 'appt' | 'block'; id: string; startMs: number; endMs: number; status: string; name: string; services: string[]};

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

type Dispatch = (a: SessionAction) => void;
const SERVICE_LABEL: Record<string, string> = {in_service: 'Checked in', no_show: 'Marked as no-show'};

/** The barber's day: visits and time off in start order, the now line between them, check-in and no-show with undo. */
export function Today({membershipId, dayKey, nowMs, tz, session: st, dispatch}: {
  membershipId: string; dayKey: string; nowMs: number; tz: string; session: SessionState; dispatch: Dispatch;
}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const agenda = React.useMemo(() => queries.dayAgenda(s.ds, membershipId, dayKey), [s.ds, membershipId, dayKey]);
  const dayStart = React.useMemo(() => model.startOfLocalDay(tz, dayKey), [tz, dayKey]);
  const dayEnd = React.useMemo(() => model.endOfLocalDay(tz, dayKey), [tz, dayKey]);
  const blocks = React.useMemo(() => blocksOf(s.ds.timeOff, membershipId, dayStart, dayEnd), [s.ds, membershipId, dayStart, dayEnd]);
  const names = React.useMemo(() => new Map(agenda.entries.map((e) => [e.id, e.customerName ?? 'Walk-in'])), [agenda]);
  const visits: Item[] = agenda.entries.map((e) => ({kind: 'appt', id: e.id, startMs: e.startMs, endMs: e.endMs, status: session.statusOf(st, e), name: e.customerName ?? 'Walk-in', services: e.items.map((i) => i.nameSnapshot)}));
  const rows: Item[] = timeline.merge(visits, blocks);
  const inDay = nowMs >= dayStart && nowMs < dayEnd;
  const withNow = timeline.placeNow(rows, inDay ? nowMs : null);
  const isToday = dayKey === s.startDay;
  const last = st.undo[st.undo.length - 1];
  const lastMsg = last ? `${SERVICE_LABEL[st.overrides[last.id]] ?? 'Updated'} ${names.get(last.id) ?? 'visit'}. Undo is available.` : '';
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <View accessibilityRole="header" style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Today</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{isToday ? `${agenda.entries.length} visits, ${blocks.length} time off` : dayKey}</Text>
      </View>
      <View accessibilityLiveRegion="polite" accessibilityRole="text">
        {lastMsg ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{lastMsg}</Text> : null}
      </View>
      {withNow.length === 0 ? (
        <EmptyState headline="No visits today" body="Nothing is booked on your chair for this day." icon="event_available" />
      ) : (
        <Block title="Timeline">
          {withNow.map((r) => {
            if (r.kind === 'now') return <NowLine key="now" nowMs={nowMs} tz={tz} />;
            if (r.kind === 'block') return <BlockRow key={`b-${r.id}`} startMs={r.startMs} endMs={r.endMs} reason={r.name} tz={tz} />;
            return (
              <AgendaRow key={r.id} id={r.id} startMs={r.startMs} endMs={r.endMs} status={r.status} name={r.name} services={r.services} tz={tz}
                canAct={isToday} onCheckIn={() => dispatch({type: 'checkIn', id: r.id, from: 'confirmed'})} onNoShow={() => dispatch({type: 'noShow', id: r.id, from: 'confirmed'})} />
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
