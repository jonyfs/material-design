import React from 'react';
import {View, Text, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';

/**
 * Small count or dot marker, usually pinned to an icon.
 *
 * RN has no `position: absolute` relative to a parent's border box unless the parent is
 * `position: relative` — which View is by default here — so the offsets below are reliable. What is
 * NOT reliable is overflow: a badge pinned outside its parent is clipped if any ancestor sets
 * `overflow: 'hidden'`. Pin badges inside a wrapper that does not clip.
 *
 * The announcement and the display deliberately differ: `max` truncates what is drawn because the
 * pill has a width limit, but a screen reader does not, so it hears the real number.
 */
export interface BadgeProps {
  /** Omit for the 6dp dot. */
  count?: number | string;
  /** Cap the displayed number — 100 renders '99+' when max is 99. */
  max?: number;
  /** What the count means, e.g. 'unread messages'. Announced as "3 unread messages". */
  label?: string;
  style?: object;
}

const styles = StyleSheet.create({
  dot: {width: 6, height: 6, borderRadius: 3},
  pill: {minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  label: {fontSize: 11, lineHeight: 16, fontWeight: '500'},
});

export function Badge({count, max = 999, label, style}: BadgeProps) {
  const {colors} = useTheme();
  if (count === undefined || count === null) {
    return (
      <View
        accessibilityRole="text"
        accessibilityLabel={label || 'New activity'}
        style={[styles.dot, {backgroundColor: colors.error}, style]}
      />
    );
  }
  const text = typeof count === 'number' && count > max ? `${max}+` : String(count);
  return (
    <View
      accessibilityRole="text"
      /* The truncated text is what is SHOWN; the announcement uses the real count, because "99+" is
         a layout compromise and a screen reader has no width limit. */
      accessibilityLabel={label ? `${count} ${label}` : String(count)}
      style={[styles.pill, {backgroundColor: colors.error}, style]}>
      <Text style={[styles.label, {color: colors.onError}]}>{text}</Text>
    </View>
  );
}
