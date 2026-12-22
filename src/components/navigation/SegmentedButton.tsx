import React from 'react';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {isDev} from '../../isDev.js';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {segmentSemantics} from './segmentSemantics';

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
  /** Accessible name of the group (for example "Time range"). Without it the group is announced with no name. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%'},
  content: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, flexShrink: 1, minWidth: 0},
  seg: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48, minWidth: 48, flexShrink: 1, paddingVertical: 4, paddingHorizontal: 12, borderTopWidth: 1, borderBottomWidth: 1},
});

export function SegmentedButton({
  segments = [], selected = [], multiSelect = false, disabled = false, onChange, accessibilityLabel, style,
}: SegmentedButtonProps) {
  const {colors, shape, state, typescale} = useTheme();
  /* An icon-only segment with no `accessibilityLabel` is an unnamed radio. Types cannot require it (a segment may have
     a label instead), so say so in development, once per mount rather than on every render, as Fab does. */
  const warned = React.useRef(false);
  if (!warned.current && isDev()) {
    const unnamed = segments.filter((s) => !s.label && !s.accessibilityLabel).map((s) => s.key);
    if (unnamed.length) {
      warned.current = true;
      console.warn(`SegmentedButton: pass accessibilityLabel (or label) for segment(s) ${unnamed.join(', ')}; an icon-only segment has no accessible name.`);
    }
  }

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
      style={[styles.row, style]}>
      {segments.map((s, i) => {
        const on = selected.includes(s.key);
        const sem = segmentSemantics(multiSelect, on);
        const first = i === 0;
        const last = i === segments.length - 1;
        const corners = {
          borderTopStartRadius: first ? shape.full : 0, borderBottomStartRadius: first ? shape.full : 0,
          borderTopEndRadius: last ? shape.full : 0, borderBottomEndRadius: last ? shape.full : 0,
        };
        const ink = on && !disabled ? colors.onSecondaryContainer : colors.onSurface;
        return (
          <Pressable
            key={s.key}
            onPress={() => toggle(s.key)}
            /* Single-select is a radio set and multi-select a checkbox set (on purpose, #56), and the
               difference is the whole reason the control exists. Announced as buttons,
               five segments are five unrelated actions with no indication that picking one drops
               another. */
            accessibilityRole={multiSelect ? 'checkbox' : 'radio'}
            /* `checked` rather than `selected`: `aria-selected` is not a supported attribute on
               role="radio". */
            accessibilityState={{checked: on, disabled}}
            /* react-native-web 0.21 does not emit `aria-checked` from `accessibilityState.checked`, so it is set
               explicitly below (role radio/checkbox requires it). Set once, here only. */
            accessibilityLabel={s.accessibilityLabel ?? s.label}
            role={sem.role}
            aria-checked={sem.checked}
            aria-disabled={disabled}
            disabled={disabled}
            {...(multiSelect ? {} : roving(i))}
            /* Space toggles on the web (Pressable only does Enter for these roles; Enter stays with Pressable so
               it does not fire twice). Composed after the roving spread so arrow-key handling is kept. */
            {...(disabled ? null : ({onKeyDown: (e: any) => {
              spaceKeyHandler(() => toggle(s.key))(e);
              if (!multiSelect) (roving(i) as any).onKeyDown?.(e);
            }} as object))}
            style={[
              styles.seg,
              {
                borderColor: disabled ? 'transparent' : colors.outline,
                /* One 1dp divider per seam, drawn by the segment before it. Half a pixel on each side rounds up to 1px
                   each at 1x density, so the seams came out 2px against a 1px outline. */
                borderStartWidth: first ? 1 : 0,
                borderEndWidth: 1,
                backgroundColor: on && !disabled ? colors.secondaryContainer : 'transparent',
                ...corners,
              },
            ]}>
            {({pressed, hovered, focused}: PressState) => (<>
            {/* Disabled follows the M3 tones (#210): outline and selected container are onSurface at 12%, content is onSurface
                at 38%, as sibling layers. This one redraws the segment's own borders, which stay on the root, transparent,
                so the size does not change; absolute children start inside the border, hence the -1. */}
            {disabled ? (
              <View pointerEvents="none" style={{
                position: 'absolute', top: -1, bottom: -1, start: first ? -1 : 0, end: -1,
                borderTopWidth: 1, borderBottomWidth: 1, borderStartWidth: first ? 1 : 0, borderEndWidth: 1, borderColor: colors.onSurface,
                backgroundColor: on ? colors.onSurface : 'transparent', opacity: state.disabledContainer, ...corners,
              }} />
            ) : null}
            <StateLayer color={ink} pressed={pressed} hovered={hovered} focused={focused} style={corners} />
            <View style={[styles.content, disabled ? {opacity: state.disabledContent} : null]}>
            {on ? <Icon name="check" size={18} color={ink} /> : (s.icon ? <Icon name={s.icon} size={18} color={ink} /> : null)}
            {/* No `numberOfLines` clamp — the third instance of the same defect, after `NavigationBar`
                and `ShortNavigationBar`. It compiles to `text-overflow: ellipsis` on a box that
                flex settles at exactly content width (Day 20.6/20.6, Week 51.7/51.7, Month 27.2/27.2
                measured), so a sub-pixel metric difference renders "Wee…" on a segment with room to
                spare. Segment labels are one short word by contract, so the clamp protected nothing.
                Chart axis labels keep their clamp: those have an explicit `width` and truncating them
                IS the intent — the defect only exists where the box is content-sized. */}
            {s.label ? <Text style={[typescale.labelLarge, {flexShrink: 1, textAlign: 'center', color: ink}]}>{s.label}</Text> : null}
            </View>
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}
