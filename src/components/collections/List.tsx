import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import type {ViewProps} from '../../rn';
import {hintProps, rowName, useHintRef} from '../a11yProps';
import {useTheme} from '../../theme/ThemeContext';

/**
 * List and ListItem — a vertical run of rows, each with a leading slot, headline + optional
 * supporting text, and a trailing slot.
 *
 * Row height follows line count (56dp one-line, 72dp two-line), and the supporting text is clamped
 * with numberOfLines rather than CSS ellipsis, because RN has no text-overflow. A row with onPress
 * becomes a Pressable with a state layer; without, it is a plain View — a list of static rows should
 * not look tappable.
 */
export interface ListProps extends Omit<ViewProps, 'style' | 'children'> { children?: React.ReactNode; style?: object; }
export interface ListItemProps extends Omit<ViewProps, 'style' | 'children'> {
  headline: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Accessible name of the row. Without it the name is built from the headline and supporting text. */
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the row does. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Any other accessibility or test prop (`testID`, `aria-*`) is forwarded to the row. */
  style?: object;
}

const styles = StyleSheet.create({
  list: {alignSelf: 'stretch'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8},
  text: {flex: 1, minWidth: 0},
});

export function List({children, style, ...rest}: ListProps) {
  const {colors} = useTheme();
  return <View {...rest} style={[styles.list, {backgroundColor: colors.surface}, style]}>{children}</View>;
}

export function ListItem({headline, supporting, leading, trailing, onPress, accessibilityLabel, accessibilityHint, 'aria-description': ariaDescription, style, ...rest}: ListItemProps) {
  const {colors, typescale} = useTheme();
  const hintText = accessibilityHint || ariaDescription;
  const hintRef = useHintRef(hintText);
  /* Defaults to headline plus supporting, so a pressable row is not named by its trailing slot. */
  const custom = accessibilityLabel ?? rest['aria-label'];
  const a11y = {...rest, ...hintProps(hintText), ref: hintRef};
  const name = rowName(headline, supporting, custom);
  const body = (
    <>
      {leading}
      <View style={styles.text}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]} numberOfLines={2}>{headline}</Text>
        {supporting ? (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]} numberOfLines={3}>{supporting}</Text>
        ) : null}
      </View>
      {trailing}
    </>
  );
  const rowStyle = [styles.item, supporting ? {minHeight: 72} : null, style];
  if (!onPress) return <View {...a11y} accessibilityLabel={custom} style={rowStyle}>{body}</View>;
  return (
    <Pressable
      {...a11y}
      accessibilityLabel={name}
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [...rowStyle, pressed ? {backgroundColor: colors.surfaceContainerHighest} : null]}>
      {body}
    </Pressable>
  );
}
