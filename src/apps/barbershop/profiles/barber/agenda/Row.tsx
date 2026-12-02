import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Tonal, VisitStatus} from '../../../features/ui/ui';
import {timeOf} from '../../../features/ui/fmt';

/** One visit of the day, status shown as a text chip (never colour alone). Check-in and no-show appear only while the visit is confirmed and the day is today. */
export function AgendaRow({id, startMs, endMs, status, name, services, tz, canAct, onCheckIn, onNoShow}: {
  id: string; startMs: number; endMs: number; status: string; name: string; services: string[]; tz: string;
  canAct: boolean; onCheckIn: () => void; onNoShow: () => void;
}) {
  const {colors, typescale} = useTheme();
  const minutes = Math.round((endMs - startMs) / 60000);
  const when = `${timeOf(startMs, tz)} to ${timeOf(endMs, tz)}`;
  const acts = canAct && status === 'confirmed';
  return (
    <Tonal style={{gap: 8}} pad={12}>
      <View testID={`visit-${id}`} accessible accessibilityLabel={`${when}, ${name}, ${services.join(' and ')}, ${minutes} min`} style={{gap: 6}}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
          <Text style={[typescale.titleSmall, {color: colors.onSurface, flexShrink: 1}]}>{when}</Text>
          <VisitStatus status={status} />
        </View>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{name}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${services.join(' and ') || 'Visit'}, ${minutes} min`}</Text>
      </View>
      {acts ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          <Button variant="filled" size="s" onPress={onCheckIn}>{`Check in ${name}`}</Button>
          <Button variant="outlined" size="s" onPress={onNoShow}>{`Mark ${name} as no-show`}</Button>
        </View>
      ) : null}
    </Tonal>
  );
}

/** A block of time off: shown in the day so the gaps read honestly. Not an action. */
export function BlockRow({startMs, endMs, reason, tz}: {startMs: number; endMs: number; reason: string; tz: string}) {
  const {colors, typescale} = useTheme();
  return (
    <View accessibilityLabel={`Time off, ${timeOf(startMs, tz)} to ${timeOf(endMs, tz)}, ${reason}`} style={{backgroundColor: colors.surfaceContainerHighest, padding: 12, gap: 4, borderRadius: 12}}>
      <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`Time off, ${timeOf(startMs, tz)} to ${timeOf(endMs, tz)}`}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{reason}</Text>
    </View>
  );
}

/** The current time, as a labelled rule. */
export function NowLine({nowMs, tz}: {nowMs: number; tz: string}) {
  const {colors, typescale} = useTheme();
  const label = `Now, ${timeOf(nowMs, tz)}`;
  return (
    <View accessibilityLabel={label} accessibilityRole="text" style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24}}>
      <View style={{flex: 1, height: 2, backgroundColor: colors.primary}} />
      <Text style={[typescale.labelMedium, {color: colors.primary}]}>{label}</Text>
    </View>
  );
}
