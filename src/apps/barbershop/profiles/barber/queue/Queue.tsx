import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Button} from '../../../../../components/buttons/Button';
import {TextField} from '../../../../../components/forms/TextField';
import {useSuite} from '../../../features/suite/suite';
import {Block, Tonal} from '../../../features/ui/ui';
import {queries, model, type Dataset} from '../../../features/engine/engine';
import type {SessionState} from '../session';
import session from '../session';
import queueModel from './queueModel';
import {timeOf} from '../../../features/ui/fmt';

const STATUS_WORD: Record<string, string> = {waiting: 'Waiting', served: 'Served', left: 'Left'};

/** A text field of a row of the dataset, or the fallback. The dataset rows are loose, so each field is checked here. */
const textOf = (v: unknown, fallback: string) => (typeof v === 'string' && v.length > 0 ? v : fallback);

/** Display name of a customer id, or null when the id is unknown. */
function nameOfCustomer(ds: Dataset, id: unknown): string | null {
  if (typeof id !== 'string') return null;
  const c = queries.table(ds, 'customers').get(id);
  if (!c) return null;
  return `${textOf(c.firstName, '')} ${textOf(c.lastName, '')}`.trim() || null;
}

/** Service names of a waitlist entry, joined with "and". */
function servicesOf(ds: Dataset, ids: unknown): string {
  const list = Array.isArray(ids) ? ids : [];
  const names = list.map((id) => textOf(queries.table(ds, 'services').get(String(id))?.name, 'Service'));
  return names.join(' and ') || 'Any service';
}

type Props = {
  membershipId: string; dayKey: string; tz: string; nowMs: number; session: SessionState;
  onAdd: (name: string) => void; onServe: (id: string, name: string) => void; onLeave: (id: string, name: string) => void;
};

/** Today's queue for the chair: walk-ins (undoable, in this session) and the engine waitlist that can take each open gap. */
export function Queue({membershipId, dayKey, tz, nowMs, session: st, onAdd, onServe, onLeave}: Props) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [draft, setDraft] = React.useState('');
  const forcedEmpty = s.viewState === 'empty';
  const walkIns = forcedEmpty ? [] : queueModel.walkInRows(st);
  const waiting = forcedEmpty ? [] : queueModel.waitingFor(s.ds.waitlistEntries, membershipId, dayKey);
  const agenda = React.useMemo(() => queries.dayAgenda(s.ds, membershipId, dayKey), [s.ds, membershipId, dayKey]);
  const offers = React.useMemo(() => {
    if (forcedEmpty) return [];
    const startOf = (min: number) => model.zonedToUtc(tz, dayKey, min);
    const match = (slot: {startMs: number; endMs: number}) => queries.matchWaitlist(s.ds, {membershipId, startMs: slot.startMs, endMs: slot.endMs, origin: 'cancellation', asOfMs: nowMs})
      .map((e) => ({id: textOf(e.id, ''), name: nameOfCustomer(s.ds, e.customerId) ?? 'Waitlist client'}));
    return queueModel.gapOffers(agenda.gaps.map((g) => ({startMs: startOf(g.startMin), endMs: startOf(g.endMin)})), match)
      .map((o) => ({...o, names: o.entries.map((e) => e.name)}));
  }, [s.ds, membershipId, dayKey, tz, nowMs, agenda, forcedEmpty]);
  const clean = session.cleanName(draft);
  const empty = walkIns.length === 0 && waiting.length === 0;
  const waitingWalkIns = walkIns.filter((w) => w.status === 'waiting').length;

  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Queue</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${waitingWalkIns} walk-ins waiting, ${waiting.length} on the waitlist for your chair`}</Text>
      </View>

      {/* Above the form: on a phone the form alone fills the scroll region, and an empty state placed under it was clipped. */}
      {empty ? (
        <EmptyState headline="Nobody in the queue" body="Add a walk-in below, or wait for the waitlist to ask for your chair." icon="group" />
      ) : null}

      <Tonal style={{gap: 12}}>
        <TextField label="Walk-in name" value={draft} onChangeText={setDraft} variant="outlined" clearable />
        <Button variant="filled" size="s" disabled={!clean} onPress={() => { if (clean) { onAdd(clean); setDraft(''); } }}>Add walk-in to the queue</Button>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Walk-ins last until you close the app; undo removes one.</Text>
      </Tonal>



      {walkIns.length > 0 ? (
        <Block title="Walk-ins">
          {walkIns.map((w) => (
            <Tonal key={w.id} style={{gap: 8}} pad={12}>
              <View accessible accessibilityLabel={`${w.name}, ${STATUS_WORD[w.status]}`} style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
                <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{w.name}</Text>
                <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{STATUS_WORD[w.status]}</Text>
              </View>
              {w.status === 'waiting' ? (
                <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                  <Button variant="filled" size="s" onPress={() => onServe(w.id, w.name)}>{`Mark ${w.name} served`}</Button>
                  <Button variant="outlined" size="s" onPress={() => onLeave(w.id, w.name)}>{`Mark ${w.name} left`}</Button>
                </View>
              ) : null}
            </Tonal>
          ))}
        </Block>
      ) : null}

      {waiting.length > 0 ? (
        <Block title="Waitlist for your chair">
          {waiting.map((e) => (
            <Tonal key={textOf(e.id, '')} style={{gap: 4}} pad={12}>
              <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{nameOfCustomer(s.ds, e.customerId) ?? 'Waitlist client'}</Text>
              <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${servicesOf(s.ds, e.serviceIds)}, wants ${textOf(e.fromDay, '')} to ${textOf(e.toDay, '')}`}</Text>
            </Tonal>
          ))}
        </Block>
      ) : null}

      <Block title="Open time the waitlist could take">
        {offers.length === 0 ? (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No open time on your chair matches a waitlist entry today.</Text>
        ) : offers.map((o) => (
          <Text key={o.startMs} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`${timeOf(o.startMs, tz)} to ${timeOf(o.endMs, tz)}: ${o.names.join(', ')}`}</Text>
        ))}
      </Block>
    </ScrollView>
  );
}
