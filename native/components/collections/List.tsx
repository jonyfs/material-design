import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';

/**
 * List and ListItem — a vertical run of rows, each with a leading slot, headline + optional
 * supporting text, and a trailing slot.
 *
 * Row height follows line count (56dp one-line, 72dp two-line), and the supporting text is clamped
 * with numberOfLines rather than CSS ellipsis, because RN has no text-overflow. A row with onPress
 * becomes a Pressable with a state layer; without, it is a plain View — a list of static rows should
 * not look tappable.
 */
export interface ListProps { children?: React.ReactNode; style?: object; }
export interface ListItemProps {
  headline: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  style?: object;
}

const styles = StyleSheet.create({
  list: {alignSelf: 'stretch'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8},
  text: {flex: 1, minWidth: 0},
});

export function List({children, style}: ListProps) {
  const {colors} = useTheme();
  return <View style={[styles.list, {backgroundColor: colors.surface}, style]}>{children}</View>;
}

export function ListItem({headline, supporting, leading, trailing, onPress, style}: ListItemProps) {
  const {colors, typescale} = useTheme();
  const body = (
    <>
      {leading}
      <View style={styles.text}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]} numberOfLines={1}>{headline}</Text>
        {supporting ? (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]} numberOfLines={2}>{supporting}</Text>
        ) : null}
      </View>
      {trailing}
    </>
  );
  const rowStyle = [styles.item, supporting ? {minHeight: 72} : null, style];
  if (!onPress) return <View style={rowStyle}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [...rowStyle, pressed ? {backgroundColor: colors.surfaceContainerHighest} : null]}>
      {body}
    </Pressable>
  );
}
