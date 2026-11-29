import React from 'react';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';

/**
 * A connected row of 2–5 segments for choosing between related options — single or multi select.
 *
 * The connected look is the detail: one outline around the group, hairlines BETWEEN segments, and
 * outer corners full while inner corners are square. RN cannot do `:first-child`/`:last-child` border
 * merging in CSS, so the per-segment radius is computed by index here. A selected segment shows a
 * check and takes the secondary-container fill.
 */
/** `label` is the visible text; an icon-only segment must pass `accessibilityLabel` instead, or it is an
 *  unnamed radio. When both are set, the accessible name is `accessibilityLabel`. */
export interface Segment { key: string; label?: string; icon?: string; accessibilityLabel?: string; }
export interface SegmentedButtonProps {
  segments?: Segment[];
  selected?: string[];
  multiSelect?: boolean;
  disabled?: boolean;
  onChange?: (selected: string[]) => void;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%'},
  seg: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, minWidth: 48, flexShrink: 1, paddingVertical: 4, paddingHorizontal: 12, borderTopWidth: 1, borderBottomWidth: 1},
});

export function SegmentedButton({
  segments = [], selected = [], multiSelect = false, disabled = false, onChange, style,
}: SegmentedButtonProps) {
  const {colors, shape, typescale} = useTheme();

  const selIdx = Math.max(0, segments.findIndex((s) => selected.includes(s.key)));
  const roving = useRovingFocus(segments.length, {active: selIdx, onMove: (i) => { if (!multiSelect && segments[i]) toggle(segments[i].key); }});
  const toggle = (key: string) => {
    if (disabled) return;
    if (multiSelect) {
      onChange?.(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
    } else {
      onChange?.([key]);
    }
  };

  return (
    <View
      /* Cast through `Role`: 'group' is in RN's `Role` union and react-native-web renders it, but not in
         the `AccessibilityRole` union this prop is typed with. The value is unchanged. */
      accessibilityRole={(multiSelect ? 'group' : 'radiogroup') as Role as AccessibilityRole}
      style={[styles.row, disabled ? {opacity: 0.38} : null, style]}>
      {segments.map((s, i) => {
        const on = selected.includes(s.key);
        const first = i === 0;
        const last = i === segments.length - 1;
        return (
          <Pressable
            key={s.key}
            onPress={() => toggle(s.key)}
            /* Not "button": a single-select group is a radio set and a multi-select one is a checkbox
               set, and the difference is the whole reason the control exists. Announced as buttons,
               five segments are five unrelated actions with no indication that picking one drops
               another. */
            accessibilityRole={multiSelect ? 'checkbox' : 'radio'}
            /* `checked` only in the single-select branch: `aria-selected` is not a supported attribute on
               role="radio", and emitting both leaves the div carrying one that does not belong there. */
            accessibilityState={{checked: on, disabled}}
            /* react-native-web 0.21 does not turn `accessibilityState.checked` into `aria-checked`, and
               role="radio"/"checkbox" requires it: axe reported aria-required-attr on every segment. */
            aria-checked={on}
            accessibilityLabel={s.accessibilityLabel ?? s.label}
            disabled={disabled}
            {...(multiSelect ? {} : roving(i))}
            style={[
              styles.seg,
              {
                borderColor: colors.outline,
                borderStartWidth: first ? 1 : 0.5,
                borderEndWidth: last ? 1 : 0.5,
                backgroundColor: on ? colors.secondaryContainer : 'transparent',
                borderTopStartRadius: first ? shape.full : 0,
                borderBottomStartRadius: first ? shape.full : 0,
                borderTopEndRadius: last ? shape.full : 0,
                borderBottomEndRadius: last ? shape.full : 0,
              },
            ]}>
            {on ? <Icon name="check" size={18} color={colors.onSecondaryContainer} /> : (s.icon ? <Icon name={s.icon} size={18} color={colors.onSurface} /> : null)}
            {/* No `numberOfLines` clamp — the third instance of the same defect, after `NavigationBar`
                and `ShortNavigationBar`. It compiles to `text-overflow: ellipsis` on a box that
                flex settles at exactly content width (Day 20.6/20.6, Week 51.7/51.7, Month 27.2/27.2
                measured), so a sub-pixel metric difference renders "Wee…" on a segment with room to
                spare. Segment labels are one short word by contract, so the clamp protected nothing.
                Chart axis labels keep their clamp: those have an explicit `width` and truncating them
                IS the intent — the defect only exists where the box is content-sized. */}
            {s.label ? <Text style={[typescale.labelLarge, {flexShrink: 1, textAlign: 'center', color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{s.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
