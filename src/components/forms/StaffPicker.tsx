import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {activateOnSpace} from './keyboard.js';
import {Avatar} from '../core/Avatar';
import {Icon} from '../core/Icon';

/**
 * Choose who does it — a professional, or "Anyone available".
 *
 * "Anyone" comes first and is the default, because most clients do not care and forcing a choice costs
 * them the earliest slot. Returning clients usually want the same barber, so `lastStaffId` marks that
 * person "Your last" rather than reordering the list — a list that reorders itself breaks the habit of
 * finding someone in the same place.
 *
 * A professional who is off today stays visible and disabled with the reason, for the same reason
 * closed days stay in `WeekStrip`.
 */
export interface StaffMember { id: string; name: string; src?: string; role?: string; unavailable?: string; }
export interface StaffPickerProps {
  staff: StaffMember[];
  /** `null` means "Anyone available". */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  lastStaffId?: string;
  anyLabel?: string;
  /** Overrides for the built-in copy, for non-English apps. */
  labels?: {firstFree?: string; yourLast?: string};
  style?: object;
}

export function StaffPicker({staff = [], selected = null, onSelect, lastStaffId, anyLabel = 'Anyone', labels = {}, style}: StaffPickerProps) {
  const L = {firstFree: 'First free', yourLast: 'Your last', ...labels};
  const {colors, typescale} = useTheme();
  const item = (id, name, node, sub, disabled) => {
    const on = selected === id;
    return (
      <Pressable
        key={id ?? 'any'}
        disabled={disabled}
        onPress={() => onSelect?.(id)}
        {...({onKeyDown: disabled ? undefined : activateOnSpace(() => onSelect?.(id))} as object)}
        accessibilityRole="radio"
        role="radio"
        aria-checked={on}
        aria-disabled={disabled || undefined}
        accessibilityState={{checked: on, disabled}}
        accessibilityLabel={name + (sub ? ', ' + sub : '')}
        style={[styles.item, disabled ? {opacity: 0.38} : null]}>
        <View style={[styles.ring, {borderColor: on ? colors.primary : 'transparent'}]}>{node}</View>
        <Text style={[typescale.labelLarge, styles.center, {color: on ? colors.primary : colors.onSurface}]}>{name}</Text>
        {sub ? <Text style={[typescale.labelSmall, styles.center, {color: colors.onSurfaceVariant}]}>{sub}</Text> : null}
      </Pressable>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" style={style} contentContainerStyle={styles.row}>
      {item(null, anyLabel,
        <View style={[styles.any, {backgroundColor: colors.secondaryContainer}]}><Icon name="groups" size={28} color={colors.onSecondaryContainer} /></View>,
        L.firstFree, false)}
      {staff.map((p) => item(p.id, p.name.split(' ')[0], <Avatar name={p.name} src={p.src} size="l" />,
        p.unavailable || (p.id === lastStaffId ? L.yourLast : p.role), !!p.unavailable))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /* Room for a two-line caption under every avatar. The captions fit on one line in the live DOM and
     wrap in the raster, and the horizontal ScrollView is `overflow-y: hidden` sized to one line, so
     the second line was cut ("First / f…"). Width 84 makes one line likely; minHeight makes two safe. */
  row: {gap: 12, paddingVertical: 4, alignItems: 'flex-start'},
  item: {width: 84, minHeight: 124, alignItems: 'center', gap: 4},
  ring: {borderWidth: 2, borderRadius: 34, padding: 2},
  any: {width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center'},
  center: {textAlign: 'center'},
});
