import React from 'react';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import type {AccessibilityRole, Role} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import {useTheme} from '../../theme/ThemeProvider';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Segmented list (M3 Expressive) — rows as separate cards rather than one continuous surface, with
 * the group's outer corners large and inner corners small. That corner logic is computed per index
 * here, because RN has no positional child selectors. A selected row takes the secondary container
 * and a larger radius.
 *
 * Semantics (#206), aligned with SegmentedButton:
 * - `onSelect` with `selectedIndex`: a single choice, so a radiogroup of radios with `checked` state, one
 *   Tab stop on the checked row, arrows (up/down and left/right) move focus and selection, Space selects.
 * - `onSelect` alone: rows are actions (open a contact, a ticket), a group of plain buttons. No roving
 *   focus, so an arrow key never fires an action.
 * - neither: static content, a list of listitems.
 *
 * Also exports StaticListItem: a row that is content, not a control — no state layer, no pointer
 * affordance. Expressive added these because the interactive-only list item made every row look
 * tappable.
 */
export interface SegItem { headline: string; supporting?: string; leading?: React.ReactNode; trailing?: React.ReactNode; }
export interface SegmentedListProps {
  items?: SegItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** Accessible name of the group (for example "Workspace"). */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  list: {gap: 2, alignSelf: 'stretch'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 20, paddingVertical: 12},
  text: {flex: 1, minWidth: 0},
});

export function SegmentedList({items = [], selectedIndex, onSelect, accessibilityLabel, style}: SegmentedListProps) {
  const {colors, shape, typescale} = useTheme();
  const interactive = !!onSelect;
  const selectable = interactive && selectedIndex !== undefined;
  const roving = useRovingFocus(items.length, {active: selectedIndex ?? 0, orientation: 'both', onMove: (i) => { if (selectable) onSelect?.(i); }});
  const role = selectable ? 'radiogroup' : interactive ? 'group' : 'list';

  return (
    /* Cast through `Role`: 'group' is in RN's `Role` union and react-native-web renders it, but not in the
       `AccessibilityRole` union this prop is typed with (same as SegmentedButton). */
    <View style={[styles.list, style]} accessibilityRole={role as Role as AccessibilityRole} role={role as Role}
      accessibilityLabel={accessibilityLabel} aria-label={accessibilityLabel}>
      {items.map((it, i) => {
        const on = i === selectedIndex;
        const first = i === 0, last = i === items.length - 1;
        const corners = {
          borderTopLeftRadius: first ? shape.extraLarge : shape.extraSmall,
          borderTopRightRadius: first ? shape.extraLarge : shape.extraSmall,
          borderBottomLeftRadius: last ? shape.extraLarge : shape.extraSmall,
          borderBottomRightRadius: last ? shape.extraLarge : shape.extraSmall,
        };
        const body = (
          <>
            {it.leading}
            <View style={styles.text}>
              <Text style={[typescale.bodyLarge, {color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{it.headline}</Text>
              {it.supporting ? <Text style={[typescale.bodyMedium, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.supporting}</Text> : null}
            </View>
            {it.trailing}
          </>
        );
        const rowStyle = [
          styles.item, corners, it.supporting ? {minHeight: 72} : null,
          {backgroundColor: on ? colors.secondaryContainer : colors.surfaceContainer},
        ];
        return interactive
          ? (
            <Pressable
              key={i}
              onPress={() => onSelect(i)}
              accessibilityRole={selectable ? 'radio' : 'button'}
              /* `checked`, not `selected`: aria-selected is not valid on role radio. react-native-web 0.21 does not
                 emit aria-checked from accessibilityState, so it is also set explicitly. */
              accessibilityState={selectable ? {checked: on} : undefined}
              role={selectable ? 'radio' : 'button'}
              aria-checked={selectable ? on : undefined}
              {...(selectable ? roving(i) : {})}
              /* Space selects on the web (Pressable only handles Enter for role radio). Composed after the roving
                 spread so arrow-key handling is kept. */
              {...(selectable ? ({onKeyDown: (e: any) => {
                spaceKeyHandler(() => onSelect(i))(e);
                (roving(i) as any).onKeyDown?.(e);
              }} as object) : null)}
              style={rowStyle}>
              {({pressed, hovered, focused}: PressState) => (<>
                {/* The layer takes the row's own corners, which differ per row, so each is passed through. */}
                <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={corners.borderTopLeftRadius} pressed={pressed} hovered={hovered} focused={focused} style={corners} />
                {body}
              </>)}
            </Pressable>
          )
          : <View key={i} accessibilityRole="listitem" style={rowStyle}>{body}</View>;
      })}
    </View>
  );
}

export function StaticListItem({leading, headline, supporting, trailing, style}: {leading?: React.ReactNode; headline?: string; supporting?: string; trailing?: React.ReactNode; style?: object}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: supporting ? 72 : 56, paddingHorizontal: 16, paddingVertical: 12}, style]}>
      {leading}
      <View style={{flex: 1, minWidth: 0}}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{headline}</Text>
        {supporting ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{supporting}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}
