import React from 'react';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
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
export interface Segment { key: string; label?: string; icon?: string; }
export interface SegmentedButtonProps {
  segments?: Segment[];
  selected?: string[];
  multiSelect?: boolean;
  disabled?: boolean;
  onChange?: (selected: string[]) => void;
  /** Accessible name of the group (for example "Time range"). Without it the group is announced with no name. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignSelf: 'flex-start'},
  seg: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40, paddingHorizontal: 12, borderTopWidth: 1, borderBottomWidth: 1},
});

export function SegmentedButton({
  segments = [], selected = [], multiSelect = false, disabled = false, onChange, accessibilityLabel, style,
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
      role={multiSelect ? 'group' : 'radiogroup'}
      aria-label={accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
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
            accessibilityLabel={s.label}
            role={multiSelect ? 'checkbox' : 'radio'}
            aria-checked={on}
            aria-disabled={disabled}
            disabled={disabled}
            {...(multiSelect ? {} : roving(i))}
            /* Space toggles on the web (Pressable only does Enter for these roles). Composed after the roving
               spread so arrow-key handling is kept. */
            {...(disabled ? null : ({onKeyDown: (e: any) => {
              spaceKeyHandler(() => toggle(s.key))(e);
              if (!multiSelect) (roving(i) as any).onKeyDown?.(e);
            }} as object))}
            /* 40dp tall against a 48dp minimum. Vertical only — the segments are flush by design, so
               horizontal slop would overlap the neighbour it shares a border with. */
            hitSlop={{top: 4, bottom: 4, left: 0, right: 0}}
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
            {s.label ? <Text style={[typescale.labelLarge, {color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{s.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
