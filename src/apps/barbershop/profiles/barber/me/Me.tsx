import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {useSuite} from '../../../features/suite/suite';
import {Block, Tonal} from '../../../features/ui/ui';
import meModel from './meModel';
import {dayOf, timeOf} from '../../../features/ui/fmt';

/** This barber working hours and time off, as a read-only summary. Changing them is an owner action in a later release. */
export function Me({membershipId, nowMs, tz}: {membershipId: string; nowMs: number; tz: string}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const forcedEmpty = s.viewState === 'empty';
  const hours = React.useMemo(() => (forcedEmpty ? [] : meModel.hoursRows(s.ds.workScheduleSlots, membershipId)), [s.ds, membershipId, forcedEmpty]);
  const off = React.useMemo(() => (forcedEmpty ? [] : meModel.timeOffRows(s.ds.timeOff, membershipId, nowMs)), [s.ds, membershipId, nowMs, forcedEmpty]);
  return (
    <ScrollView focusable contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Me</Text>
      <Tonal>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Your working hours and time off are read only here. Changing them is an owner action in a later release: ask the owner to update the schedule.</Text>
      </Tonal>

      <Block title="Working hours">
        {hours.length === 0 ? (
          <EmptyState compact headline="No working hours set" body="The owner has not set hours on your chair yet." icon="schedule" />
        ) : hours.map((h) => (
          <Tonal key={h.weekday} style={{gap: 4}} pad={12}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{h.day}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{h.ranges.map((r) => `${meModel.clock(r.startMin)} to ${meModel.clock(r.endMin)}`).join(', ')}</Text>
          </Tonal>
        ))}
      </Block>

      <Block title="Time off">
        {off.length === 0 ? (
          <EmptyState compact headline="No time off planned" body="Time off that has not ended yet shows here." icon="event_available" />
        ) : off.map((t) => (
          <Tonal key={t.id} style={{gap: 4}} pad={12}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{t.reason.charAt(0).toUpperCase() + t.reason.slice(1)}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${dayOf(t.startMs, tz)}, ${timeOf(t.startMs, tz)} to ${dayOf(t.endMs, tz)}, ${timeOf(t.endMs, tz)}`}</Text>
          </Tonal>
        ))}
      </Block>
    </ScrollView>
  );
}
