import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {spaceKeyHandler} from './space-key.js';
import type {RovingKeyEvent} from '../../a11y';
import {Avatar} from '../core/Avatar';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useScrollableBody} from '../useScrollableBody';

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
 *
 * `allowAny={false}` drops "Anyone" for flows where the choice of person comes first (each with their own
 * services or prices). Nobody is picked on the user's behalf. If everyone is then off no radio can take focus,
 * so a row that overflows takes it instead and stays scrollable by keyboard.
 */
export interface StaffMember { id: string; name: string; src?: string; role?: string; unavailable?: string; }
export interface StaffPickerProps {
  staff: StaffMember[];
  /** `null` means "Anyone available", or nobody picked yet when `allowAny` is false. */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  lastStaffId?: string;
  /** Offer "Anyone" as the first choice. With `false`, `selected={null}` means nobody is picked yet. Default `true`. */
  allowAny?: boolean;
  anyLabel?: string;
  /** Overrides for the built-in copy, for non-English apps. */
  labels?: {firstFree?: string; yourLast?: string; group?: string};
  style?: object;
}

export function StaffPicker({staff = [], selected = null, onSelect, lastStaffId, allowAny = true, anyLabel = 'Anyone', labels = {}, style}: StaffPickerProps) {
  const L = {firstFree: 'First free', yourLast: 'Your last', group: 'Professionals', ...labels};
  const {colors, typescale, shape, state} = useTheme();
  const people = staff.map((p) => p.id);
  const ids = allowAny ? [null, ...people] : people;
  const isOff = (i: number) => !!staff[i - (allowAny ? 1 : 0)]?.unavailable;
  const chosen = ids.indexOf(selected);
  const firstOpen = ids.findIndex((_, i) => !isOff(i));
  /* `tabIndex` is there only while the row overflows. The hook's role is not used: this stays a radio group. */
  const {onLayout, onContentSizeChange, tabIndex} = useScrollableBody(L.group, true);
  const rowStop = firstOpen < 0 && tabIndex === 0 ? {tabIndex} : null;
  /* ARIA radio group: one tab stop (the selected radio, or else the first available one), arrows move focus and select.
     With everyone off and no "anyone", every item is disabled, so no radio is a tab stop. */
  const roving = useRovingFocus(ids.length, {active: chosen < 0 || isOff(chosen) ? firstOpen : chosen, isDisabled: isOff, onMove: (i) => onSelect?.(ids[i] ?? null)});
  const item = (id: string | null, name: string, node: React.ReactNode, sub: string | undefined, disabled: boolean) => {
    const on = selected === id;
    const idx = ids.indexOf(id);
    const rv = roving(idx);
    const fade = disabled ? {opacity: state.disabledContent} : null;
    return (
      <Pressable
        key={id ?? 'any'}
        disabled={disabled}
        onPress={() => onSelect?.(id)}
        {...({ref: rv.ref, tabIndex: disabled ? -1 : rv.tabIndex,
          /* A person who is off never takes the roving index: a pointer focus on them would leave the group with no tab stop. */
          onFocus: disabled ? undefined : rv.onFocus, onBlur: rv.onBlur,
          /* A person who went off while focused still takes the arrows, to leave them. */
          onKeyDown: (e: RovingKeyEvent) => { if (!disabled) spaceKeyHandler(() => onSelect?.(id))(e); rv.onKeyDown(e); }} as object)}
        accessibilityRole="radio"
        role="radio"
        aria-checked={on}
        aria-disabled={disabled || undefined}
        accessibilityState={{checked: on, disabled}}
        accessibilityLabel={name + (sub ? ', ' + sub : '')}
        style={[styles.item, {borderRadius: shape.medium}]}>
        {({pressed, hovered, focused}: PressState) => (<>
        {disabled ? null : <StateLayer color={on ? colors.primary : colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={focused} />}
        {/* Disabled is the M3 tone, not a faded root (#210): avatar, name and reason are on-surface content at 38%,
            each faded once, so the focus ring on the item stays at full strength. */}
        <View style={[styles.ring, {borderColor: on && !disabled ? colors.primary : 'transparent'}, fade]}>{node}</View>
        <Text style={[typescale.labelLarge, styles.center, {color: disabled ? colors.onSurface : on ? colors.primary : colors.onSurface}, fade]}>{name}</Text>
        {sub ? <Text style={[typescale.labelSmall, styles.center, {color: disabled ? colors.onSurface : colors.onSurfaceVariant}, fade]}>{sub}</Text> : null}
        </>)}
      </Pressable>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={L.group} style={style} contentContainerStyle={styles.row}
      onLayout={onLayout} onContentSizeChange={onContentSizeChange} {...rowStop}>
      {allowAny ? item(null, anyLabel,
        <View style={[styles.any, {backgroundColor: colors.secondaryContainer}]}><Icon name="groups" size={28} color={colors.onSecondaryContainer} /></View>,
        L.firstFree, false) : null}
      {staff.map((p) => item(p.id, p.name.split(' ')[0] ?? '', <Avatar name={p.name} src={p.src} size="l" />,
        p.unavailable || (p.id === lastStaffId ? L.yourLast : p.role), !!p.unavailable))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /* Room for a two-line caption under every avatar. The captions fit on one line in the live DOM and
     wrap in the raster, and the horizontal ScrollView is `overflow-y: hidden` sized to one line, so
     the second line was cut ("First / f…"). Width 84 makes one line likely; minHeight makes two safe. */
  /* 6dp above and below: the ScrollView clips, and the focus ring reaches 5dp outside an item. */
  row: {gap: 12, paddingVertical: 6, alignItems: 'flex-start'},
  item: {width: 84, minHeight: 132, paddingVertical: 4, alignItems: 'center', gap: 4},
  ring: {borderWidth: 2, borderRadius: 34, padding: 2},
  any: {width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center'},
  center: {textAlign: 'center'},
});
