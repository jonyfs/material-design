import React from 'react';
import {View, Text, Pressable, Platform, StyleSheet, type ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * A label, a dotted leader and a trailing value on one line: a price on a menu board, a figure in a summary.
 *
 * The leader takes the eye from the name to its value across a wide gap. A long label wraps and the value stays whole
 * at the end. For a row with an icon, supporting text or a control use `ListItem`.
 *
 * Pressable only with `onPress`; it is then a button named "label, value", with at least 48dp of height.
 */
export interface LeaderRowProps {
  label: string;
  /** At the end of the row, in tabular figures. Already formatted: "$24", "45 min". */
  value: string;
  onPress?: () => void;
  /** Replaces the default name of a pressable row, "label, value". */
  accessibilityLabel?: string;
  /** Corner radius of the state layer and focus ring of a pressable row. Default `shape.medium`. */
  radius?: number;
  style?: ViewStyle;
}

const styles = StyleSheet.create({
  row: {minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4},
  label: {flexShrink: 1},
  leader: {flex: 1, minWidth: 16, marginTop: 10},
  /* React Native draws no dotted line from one border alone, so on a device a dotted box is clipped to its top edge. */
  clip: {height: 1, overflow: 'hidden'},
  box: {height: 4, borderWidth: 1, borderStyle: 'dotted'},
  line: {borderBottomWidth: 1, borderStyle: 'dotted'},
  value: {flexShrink: 0, fontVariant: ['tabular-nums']},
});

export function LeaderRow({label, value, onPress, accessibilityLabel, radius, style}: LeaderRowProps) {
  const {colors, typescale, shape} = useTheme();
  const text = [typescale.titleMedium, {color: colors.onSurface}];
  const body = (
    <>
      <Text style={[text, styles.label]}>{label}</Text>
      {Platform.OS === 'web'
        ? <View style={[styles.leader, styles.line, {borderBottomColor: colors.outline}]} />
        : <View style={[styles.leader, styles.clip]}><View style={[styles.box, {borderColor: colors.outline}]} /></View>}
      <Text style={[text, styles.value]}>{value}</Text>
    </>
  );
  if (!onPress) return <View accessibilityLabel={accessibilityLabel} style={[styles.row, style]}>{body}</View>;
  const r = radius ?? shape.medium;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? `${label}, ${value}`} onPress={onPress} style={[styles.row, {borderRadius: r}, style]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={colors.onSurface} radius={r} pressed={pressed} hovered={hovered} focused={focused} />
        {body}
      </>)}
    </Pressable>
  );
}
