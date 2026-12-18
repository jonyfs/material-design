import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {spaceKeyHandler} from './space-key.js';
import {outlineStyles} from '../buttons/outlineTone.js';

/**
 * Choose a start time from what is actually free.
 *
 * Slots are grouped into Morning / Afternoon / Evening because that is how people decide ("after work"),
 * and a flat list of 24 times makes them scan for the 17:00 row. Groups with nothing free still render,
 * with a line saying so: an Evening heading that vanishes on a full day reads as "this shop closes at six".
 *
 * Taken slots are shown disabled, not removed. Removing them makes the gaps invisible, and a client
 * looking for 15:00 cannot tell "taken" from "not offered".
 *
 * Every slot is a 48dp target in a wrapping grid; never a dropdown. Times are formatted with
 * `Intl.DateTimeFormat` in `timeZone` — the SHOP's zone, not the device's, which is the bug every booking
 * app ships once: a client travelling sees the shop's slots shifted by their own offset.
 */
export interface TimeSlot { start: string; available?: boolean; }
export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  /** ISO datetime of the chosen slot. */
  selected?: string;
  onSelect?: (start: string) => void;
  /** IANA zone of the shop, e.g. "America/Sao_Paulo". */
  timeZone?: string;
  locale?: string;
  labels?: {morning?: string; afternoon?: string; evening?: string; none?: string; taken?: string};
  style?: object;
}

export function TimeSlotPicker({slots = [], selected, onSelect, timeZone, locale, labels = {}, style}: TimeSlotPickerProps) {
  const {colors, typescale, shape, state} = useTheme();
  const fmt = React.useMemo(() => new Intl.DateTimeFormat(locale, {hour: '2-digit', minute: '2-digit', timeZone}), [locale, timeZone]);
  const hourOf = React.useMemo(() => new Intl.DateTimeFormat('en-GB', {hour: 'numeric', hourCycle: 'h23', timeZone}), [timeZone]);
  const L: Record<string, string> = {morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', none: 'Nothing free', taken: 'taken', ...labels};
  const groups: {morning: any[]; afternoon: any[]; evening: any[]} = {morning: [], afternoon: [], evening: []};
  for (const s of slots) {
    const h = Number(hourOf.format(new Date(s.start)));
    (h < 12 ? groups.morning : h < 18 ? groups.afternoon : groups.evening).push(s);
  }
  return (
    <View style={[styles.root, style]}>
      {Object.entries(groups).map(([k, list]) => list.length ? (
        <View key={k} style={styles.group}>
          <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurfaceVariant}]}>{L[k]}</Text>
          {list.some((s) => s.available !== false) ? (
            <View accessibilityRole="radiogroup" accessibilityLabel={L[k]} style={styles.grid}>
              {list.map((s) => {
                const on = s.start === selected, free = s.available !== false;
                /* A taken slot is disabled with the M3 tones, not a faded root (#210): the outline is on-surface at
                   12% on a sibling layer (as an outlined Button) and the struck-through time on-surface at 38%. */
                const outline = outlineStyles({disabled: !free, border: on ? colors.primary : colors.outlineVariant, radius: shape.small,
                  onSurface: colors.onSurface, disabledContainer: state.disabledContainer});
                return (
                  <Pressable
                    key={s.start}
                    disabled={!free}
                    onPress={() => onSelect?.(s.start)}
                    {...({onKeyDown: free ? spaceKeyHandler(() => onSelect?.(s.start)) : undefined} as object)}
                    accessibilityRole="radio"
                    role="radio"
                    aria-checked={on}
                    aria-disabled={!free || undefined}
                    accessibilityState={{checked: on, disabled: !free}}
                    accessibilityLabel={fmt.format(new Date(s.start)) + (free ? '' : ', ' + L.taken)}
                    style={[styles.slot, {borderRadius: shape.small, backgroundColor: on && free ? colors.primary : 'transparent'}, outline.root]}>
                    {outline.layer ? <View pointerEvents="none" style={outline.layer} /> : null}
                    <Text style={[typescale.labelLarge, {color: on && free ? colors.onPrimary : colors.onSurface,
                      textDecorationLine: free ? 'none' : 'line-through', fontVariant: ['tabular-nums']},
                      free ? null : {opacity: state.disabledContent}]}>
                      {fmt.format(new Date(s.start))}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{L.none}</Text>}
        </View>
      ) : null)}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {gap: 20},
  group: {gap: 10},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  slot: {minWidth: 76, minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center'},
});
