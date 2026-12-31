import React from 'react';
import {View, Text, Pressable, Platform, StyleSheet, type ViewStyle, type ViewProps} from '../../rn';
import {hintProps, useHintRef} from '../a11yProps';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {ScreenReaderOnly} from '../core/SpokenText';
import type {PressState} from '../pressState';

/**
 * A label, a dotted leader and a trailing value on one line: a price on a menu board, a figure in a summary.
 *
 * The leader takes the eye from the name to its value across a wide gap. A long label wraps and the value stays whole
 * at the end, up to 60% of the row. For a row with an icon, supporting text or a control use `ListItem`.
 *
 * Assistive tech reads the row as one item, "label, value". Pressable only with `onPress`; it is then a button with at
 * least 48dp of height.
 */
export interface LeaderRowProps extends Omit<ViewProps, 'style' | 'children'> {
  label: string;
  /** At the end of the row, in tabular figures. Already formatted: "$24", "45 min". */
  value: string;
  onPress?: () => void;
  /** Replaces what assistive tech says for the row, "label, value". */
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the row does. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Corner radius of the state layer and focus ring of a pressable row. Default `shape.medium`. */
  radius?: number;
  style?: ViewStyle;
}

const styles = StyleSheet.create({
  row: {minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingVertical: 8},
  label: {flexShrink: 1, minWidth: 0},
  wordGap: {position: 'absolute'},
  leader: {flex: 1, minWidth: 16, marginTop: 10},
  /* React Native draws no dotted line from one border alone, so on a device a dotted box is clipped to its top edge. */
  clip: {height: 1, overflow: 'hidden'},
  box: {height: 4, borderWidth: 1, borderStyle: 'dotted'},
  line: {borderBottomWidth: 1, borderStyle: 'dotted'},
  value: {flexShrink: 0, maxWidth: '60%', fontVariant: ['tabular-nums']},
});

export function LeaderRow({label, value, onPress, accessibilityLabel, accessibilityHint, 'aria-description': ariaDescription, radius, style, 'aria-label': ariaLabel, ...rest}: LeaderRowProps) {
  const {colors, typescale, shape} = useTheme();
  const hintText = accessibilityHint || ariaDescription;
  const hintRef = useHintRef(hintText);
  /* `testID`, `aria-*` and the hint go on the row's own node, as on `ListItem`. */
  const passed = {...rest, ...hintProps(hintText), ref: hintRef};
  const text = [typescale.titleMedium, {color: colors.onSurface}];
  /* A static row on the web says its name in one hidden text instead (below), so the drawn ones are hidden. */
  const drawn = !onPress && Platform.OS === 'web' ? {'aria-hidden': true} : null;
  const body = (
    <>
      <Text {...drawn} style={[text, styles.label]}>{label}</Text>
      {/* An empty absolute Text keeps a space between label and value, so a pressable row's visible text reads
          "Haircut R$55.00" and its name contains it (WCAG 2.5.3), as FileUpload does. It takes no gap. */}
      {onPress ? <Text style={styles.wordGap}>{' '}</Text> : null}
      {Platform.OS === 'web'
        ? <View style={[styles.leader, styles.line, {borderBottomColor: colors.outline}]} />
        : <View style={[styles.leader, styles.clip]}><View style={[styles.box, {borderColor: colors.outline}]} /></View>}
      <Text {...drawn} style={[text, styles.value]}>{value}</Text>
    </>
  );
  const name = accessibilityLabel ?? ariaLabel ?? `${label}, ${value}`;
  if (!onPress) {
    /* One item: an accessible View on a device. A plain div cannot carry `aria-label`, so on the web the drawn texts
       are hidden and the name is written for screen readers only, as in `SpokenText`. */
    return Platform.OS === 'web'
      ? <View {...passed} style={[styles.row, style]}>{body}<ScreenReaderOnly>{name}</ScreenReaderOnly></View>
      : <View accessible {...passed} accessibilityLabel={name} style={[styles.row, style]}>{body}</View>;
  }
  const r = radius ?? shape.medium;
  return (
    <Pressable {...passed} accessibilityRole="button" accessibilityLabel={name} onPress={onPress} style={[styles.row, {borderRadius: r}, style]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={colors.onSurface} radius={r} pressed={pressed} hovered={hovered} focused={focused} />
        {body}
      </>)}
    </Pressable>
  );
}
