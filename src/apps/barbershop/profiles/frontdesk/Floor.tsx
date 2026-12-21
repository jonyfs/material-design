import React from 'react';
import {View, Text, ScrollView, type ViewStyle} from '../../../../rn';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {EmptyState} from '../../../../components/collections/EmptyState';
import {TextField} from '../../../../components/forms/TextField';
import {Block, Tonal, VisitStatus} from '../../features/ui/ui';
import {timeOf} from '../../features/ui/fmt';
import {useSuite} from '../../features/suite/suite';
import session, {type FrontState} from './session';
import model from './frontDeskModel';
import type {VisitRow} from './frontDeskData';

/** Waiting walk-ins in arrival order, then the ones already served or gone. */
/** Scroll padding keeps a focused control clear of the scroll edge, so its focus ring is not clipped when Tab scrolls it into view. */
const scrollStyle: ViewStyle & {scrollPaddingBottom?: number; scrollPaddingTop?: number} = {scrollPaddingBottom: 32, scrollPaddingTop: 32};

/** One action in a wrapping row. Never wider than the row, so a long name wraps inside the button. */
const ACTION = {minHeight: 48, maxWidth: '100%', justifyContent: 'center'} as const;

type WalkInStatus = 'waiting' | 'served' | 'left';
function walkInRows(state: FrontState): {id: string; name: string; status: WalkInStatus}[] {
  const rows = state.walkIns.map((w): {id: string; name: string; status: WalkInStatus} => {
    const mark: WalkInStatus | undefined = state.queue[w.id];
    return {id: w.id, name: w.name, status: mark ?? 'waiting'};
  });
  return [...rows.filter((r) => r.status === 'waiting'), ...rows.filter((r) => r.status !== 'waiting')];
}

type Props = {
  visits: VisitRow[]; state: FrontState; nowMs: number; tz: string; avgMin: number; barbers: number;
  onCheckIn: (v: VisitRow) => void; onNoShow: (v: VisitRow) => void;
  onWalkIn: (name: string) => void; onServe: (id: string, name: string) => void; onLeave: (id: string, name: string) => void;
};

/** The live floor: every visit of the day across the shop's chairs, in three groups, with the walk-in queue beside them. */
export function Floor({visits, state, nowMs, tz, avgMin, barbers, onCheckIn, onNoShow, onWalkIn, onServe, onLeave}: Props) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [draft, setDraft] = React.useState('');
  const groups = React.useMemo(() => model.floorGroups(visits, state, nowMs), [visits, state, nowMs]);
  const walkIns = walkInRows(state);
  const waitingCount = walkIns.filter((w) => w.status === 'waiting').length;
  const estimate = model.waitEstimateMin(waitingCount, avgMin, barbers);
  const clean = session.cleanName(draft);
  const empty = visits.length === 0 && walkIns.length === 0;

  const visitCard = (v: VisitRow, action: React.ReactNode) => (
    <Tonal key={v.id} style={{gap: 8}} pad={12}>
      <View accessible accessibilityLabel={`${timeOf(v.startMs, tz)}, ${v.client}, ${v.chair}, ${v.barber}`} style={{gap: 2}}>
        <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${timeOf(v.startMs, tz)}  ${v.client}`}</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${v.chair} with ${v.barber}`}</Text>
      </View>
      <VisitStatus status={v.status} />
      {action}
    </Tonal>
  );

  return (
    <ScrollView style={scrollStyle} contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 960, alignSelf: 'center'}}>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Floor</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${groups.arriving.length} arriving, ${groups.inChair.length} in the chair, ${walkIns.filter((w) => w.status === 'waiting').length} walk-ins waiting`}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{waitingCount === 0 ? 'No wait for a new walk-in.' : `A new walk-in waits about ${estimate} min (estimate).`}</Text>
      </View>

      {empty ? <EmptyState headline="Nobody on the floor" body="No visits are booked today and no walk-ins are waiting. Add a walk-in below." icon="door_front" /> : null}

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        <View style={{flexGrow: 1, flexBasis: 280, gap: 12}}>
          <Block title={`Arriving (${groups.arriving.length})`}>
            {groups.arriving.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No visit is still to arrive.</Text> : null}
            {groups.arriving.map((v) => visitCard(v, (
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                <View style={ACTION}><Button variant="filled" size="m" onPress={() => onCheckIn(v)}>{`Check in ${v.client}`}</Button></View>
                <View style={ACTION}><Button variant="outlined" size="m" onPress={() => onNoShow(v)}>{`Mark ${v.client} as no-show`}</Button></View>
              </View>
            )))}
          </Block>
        </View>
        <View style={{flexGrow: 1, flexBasis: 280, gap: 12}}>
          <Block title={`In the chair (${groups.inChair.length})`}>
            {groups.inChair.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Nobody is in a chair.</Text> : null}
            {groups.inChair.map((v) => visitCard(v, null))}
          </Block>
        </View>
        <View style={{flexGrow: 1, flexBasis: 280, gap: 12}}>
          <Block title={`Finished (${groups.finished.length})`}>
            {groups.finished.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Nothing finished yet.</Text> : null}
            {groups.finished.map((v) => visitCard(v, null))}
          </Block>
        </View>
      </View>

      <Block title="Walk-ins">
        <Tonal style={{gap: 12}}>
          <TextField label="Walk-in name" value={draft} onChangeText={setDraft} variant="outlined" clearable />
          <Button variant="filled" size="m" disabled={!clean} onPress={() => { if (clean) { onWalkIn(clean); setDraft(''); } }}>Add walk-in</Button>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Walk-ins last until you close the app. ${s.barbers.length} barbers share the queue.`}</Text>
        </Tonal>
        {walkIns.map((w) => (
          <Tonal key={w.id} style={{gap: 8}} pad={12}>
            <View accessible accessibilityLabel={`${w.name}, ${w.status === 'waiting' ? 'Waiting' : w.status === 'served' ? 'Served' : 'Left'}`} style={{flexDirection: 'row', justifyContent: 'space-between', gap: 8}}>
              <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{w.name}</Text>
              <Text style={[typescale.labelLarge, {color: colors.onSurfaceVariant}]}>{w.status === 'waiting' ? 'Waiting' : w.status === 'served' ? 'Served' : 'Left'}</Text>
            </View>
            {w.status === 'waiting' ? (
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                <View style={ACTION}><Button variant="filled" size="s" onPress={() => onServe(w.id, w.name)}>{`Mark ${w.name} served`}</Button></View>
                <View style={ACTION}><Button variant="outlined" size="s" onPress={() => onLeave(w.id, w.name)}>{`Mark ${w.name} left`}</Button></View>
              </View>
            ) : null}
          </Tonal>
        ))}
      </Block>
    </ScrollView>
  );
}
