import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {useSuite} from '../../../features/suite/suite';
import {dayOf, timeOf} from '../../../features/ui/fmt';
import {Block, Tap, Tonal} from '../../../features/ui/ui';
import {queries} from '../../../features/engine/engine';

/** Moves a YYYY-MM-DD key by whole days (calendar arithmetic in UTC, so no zone shift). */
export function addDays(dayKey: string, n: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Calendar: one day of one chair at a time, with previous and next day controls. */
export function Calendar() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [member, setMember] = React.useState(s.barbers[0]?.id ?? '');
  const [day, setDay] = React.useState(s.startDay);
  const agenda = React.useMemo(() => (s.viewState === 'empty' || !member ? null : queries.dayAgenda(s.ds, member, day)), [s.ds, s.viewState, member, day]);
  const who = s.barbers.find((b) => b.id === member);
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Calendar</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Chair" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {s.barbers.map((b) => (
          <Tap key={b.id} role="radio" checked={member === b.id} label={`Chair ${s.barbers.indexOf(b) + 1}`} onPress={() => setMember(b.id)} radius={999}
            style={{minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: member === b.id ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.labelLarge, {color: member === b.id ? colors.onSecondaryContainer : colors.onSurface}]}>{`Chair ${s.barbers.indexOf(b) + 1}`}</Text>
          </Tap>
        ))}
      </View>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" onPress={() => setDay((d) => addDays(d, -1))}>Previous day</Button>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[typescale.titleMedium, {color: colors.onSurface, flexGrow: 1}]}>{`${day} (${dayOf(Date.parse(`${day}T12:00:00Z`), s.tz)})`}</Text>
        <Button variant="tonal" size="m" onPress={() => setDay((d) => addDays(d, 1))}>Next day</Button>
        <Button variant="text" size="m" onPress={() => setDay(s.startDay)}>Back to first day</Button>
      </View>
      <Block title={`${who ? `Chair ${s.barbers.indexOf(who) + 1}` : 'No chair'}, ${day}`}>
        {!agenda || agenda.entries.length === 0
          ? <Tonal><Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No bookings on this day for this chair.</Text></Tonal>
          : agenda.entries.map((e) => (
            <Tonal key={e.id} level="surfaceContainer" style={{gap: 2}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${timeOf(e.startMs, s.tz)}, ${e.customerName ?? e.walkInName ?? 'Client'}`}</Text>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Status: ${e.status.replace('_', ' ')}`}</Text>
            </Tonal>
          ))}
        {agenda && agenda.gaps.length > 0 ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${agenda.gaps.length} free gap${agenda.gaps.length === 1 ? '' : 's'} in the day.`}</Text> : null}
      </Block>
    </ScrollView>
  );
}
