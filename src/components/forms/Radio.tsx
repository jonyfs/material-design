import React from 'react';
import {Pressable, View, StyleSheet} from '../../rn';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {TouchTarget, useSlop} from '../TouchTarget';
import {spaceKeyHandler} from './space-key.js';
import {useTheme} from '../../theme/ThemeContext';
import {SelectionMark} from './SelectionMark';

/**
 * Radio button — two concentric rings, the inner one appearing when selected.
 *
 * Drawn with nested Views and border-radius rather than an SVG, so it needs no drawing dependency.
 * The inner dot grows from the centre and fades in on the theme's springs (`SelectionMark`), and leaves at once;
 * under reduced motion it only fades. Same 40dp target rule as Checkbox.
 *
 * Selection is single-choice, so this takes `selected` and `onSelect` rather than a toggle — a radio
 * that turns itself off is a checkbox, and conflating them is a common M3 porting error.
 */
export interface RadioProps {
  selected?: boolean;
  disabled?: boolean;
  error?: boolean;
  onSelect?: () => void;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  ring: {width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  dot: {width: 10, height: 10, borderRadius: 5},
});

export function Radio({
  selected = false, disabled = false, error = false, onSelect, accessibilityLabel, style,
}: RadioProps) {
  const {colors, state} = useTheme();
  /* 40dp circle: 4dp a side lifts it to 48dp. */
  const slop = useSlop(40, 40, {x: 4, y: 4});
  /* M3 gives the radio an error state (Checkbox already had one here). Both rings take the error
     role, not just the selected dot — an unselected radio in an invalid group has to show it too. */
  const active = disabled ? colors.onSurface : error ? colors.error : colors.primary;
  /* Disabled is the M3 tone, not a faded node (#210): ring and dot are on-surface, faded once to 38% on the
     ring alone, so the focus ring and touch target are never dimmed. Error does not show while disabled. */
  const ring = disabled ? colors.onSurface : error ? colors.error : selected ? colors.primary : colors.onSurfaceVariant;
  return (
    <Pressable
      onPress={onSelect}
      disabled={disabled}
      accessibilityRole="radio"
      /* react-native-web 0.21 reads `role` and `aria-*`, not `accessibilityRole`/`accessibilityState`,
         so without these the DOM node has no role or aria-checked. Native reads the props above. */
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: selected, disabled}}
      hitSlop={4}
      {...(disabled ? null : ({onKeyDown: spaceKeyHandler(() => onSelect?.())} as object))}
      style={[styles.root, style]}>
      {({pressed, hovered, focused}: PressState) => (<>
      {disabled ? null : <TouchTarget slop={slop} />}
      <StateLayer color={error ? colors.error : selected ? active : colors.onSurface} radius={20} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
      <View style={[styles.ring, {borderColor: ring}, disabled ? {opacity: state.disabledContent} : null]}>
        <SelectionMark on={selected} style={[styles.dot, {backgroundColor: active}]} />
      </View>
      </>)}
    </Pressable>
  );
}
