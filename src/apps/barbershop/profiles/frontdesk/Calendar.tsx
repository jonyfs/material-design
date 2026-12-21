import React from 'react';
import {View, Text, ScrollView} from '../../../../rn';
import {countLabel} from '../../../_shared';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {EmptyState} from '../../../../components/collections/EmptyState';
import {Block, Tap, Tonal, VisitStatus} from '../../features/ui/ui';
import {dayOf, timeOf} from '../../features/ui/fmt';
import {model} from '../../features/engine/engine';
import {useSuite} from '../../features/suite/suite';
import type {VisitRow} from './frontDeskData';

type Props = {visits: VisitRow[]; dayKey: string; tz: string; onDay: (dayKey: string) => void};

/** The shop's day, every barber and chair, with a detail panel for one visit. Money is not shown on this screen. */
export function Calendar({visits, dayKey, tz, onDay}: Props) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [picked, setPicked] = React.useState<string | null>(null);
  const first = s.ds.meta.fromDay;
  const last = s.ds.meta.toDay;
  const dayStartMs = model.startOfLocalDay(tz, dayKey);
  const selected = visits.find((v) => v.id === picked) ?? null;
  const columns = s.barbers.map((b) => ({id: b.id, visits: visits.filter((v) => v.membershipId === b.id)}));

  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1080, alignSelf: 'center'}}>
      <View style={{gap: 8}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`Calendar, ${dayOf(dayStartMs, tz)}`}</Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
          <View style={{minHeight: 48, justifyContent: 'center'}}>
            <Button variant="outlined" size="m" disabled={dayKey <= first} onPress={() => onDay(model.addDays(dayKey, -1))}>Previous day</Button>
          </View>
          <View style={{minHeight: 48, justifyContent: 'center'}}>
            <Button variant="outlined" size="m" disabled={dayKey >= last} onPress={() => onDay(model.addDays(dayKey, 1))}>Next day</Button>
          </View>
        </View>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${countLabel(visits.length, 'visit')} across ${s.barbers.length} barbers`}</Text>
      </View>

      {visits.length === 0 ? <EmptyState headline="No visits this day" body="Nothing is booked on any chair. Use the previous or next day." icon="event_available" /> : null}

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
        {columns.map((c) => {
          const barber = s.barbers.find((b) => b.id === c.id);
          const name = c.visits[0]?.barber ?? 'Barber';
          return (
            <View key={c.id} style={{flexGrow: 1, flexBasis: 240, gap: 8}}>
              <Block title={name} gap={8}>
                {c.visits.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{barber ? 'No visits.' : ''}</Text> : null}
                {c.visits.map((v) => (
                  <Tap key={v.id} role="button" onPress={() => setPicked(v.id)} radius={16}
                    style={{minHeight: 56, padding: 10, gap: 4, backgroundColor: selected?.id === v.id ? colors.secondaryContainer : colors.surfaceContainerLow}}>
                    <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${timeOf(v.startMs, tz)}  ${v.client}`}</Text>
                    <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{v.chair}</Text>
                    <VisitStatus status={v.status} />
                  </Tap>
                ))}
              </Block>
            </View>
          );
        })}
      </View>

      {selected ? (
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>{`${selected.client}, ${timeOf(selected.startMs, tz)} to ${timeOf(selected.endMs, tz)}`}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${selected.chair} with ${selected.barber}`}</Text>
          <VisitStatus status={selected.status} />
          {selected.items.map((i) => <Text key={i.id} style={[typescale.bodyMedium, {color: colors.onSurface}]}>{i.name}</Text>)}
        </Tonal>
      ) : null}
    </ScrollView>
  );
}
