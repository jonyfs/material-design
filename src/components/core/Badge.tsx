import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {badgeText, badgeAnnouncement} from './core-text.js';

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
  /** What the count means, e.g. 'unread messages'. Announced as "3 unread messages". On the dot it is the
   *  whole announcement (default "New activity"). */
  label?: string;
  /** The whole announcement, replacing "count label". For a language whose word order differs ("mensagens: 3")
   *  or that pluralises the label. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  dot: {width: 6, height: 6, borderRadius: 3},
  /* `minHeight`, not `height`: at a large system text size the 11pt label grows, and a fixed 16dp pill would let
     it spill out. Font scaling stays on, because a count is content (WCAG 1.4.4). */
  /* The corner is the theme's full shape, set below: a fixed 8dp would square off a pill taller than 16dp. */
  pill: {minWidth: 16, minHeight: 16, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center'},
  label: {fontSize: 11, lineHeight: 16, fontWeight: '500'},
});

/* `accessible` on each labelled View: on iOS a View is not an accessibility element unless it says so, and
   VoiceOver would skip the name. react-native-web does not turn it into a tab stop. */
export function Badge({count, max = 999, label, accessibilityLabel, style}: BadgeProps) {
  const {colors, shape} = useTheme();
  if (count === undefined || count === null) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel || label || 'New activity'}
        style={[styles.dot, {backgroundColor: colors.error}, style]}
      />
    );
  }
  const text = badgeText(count, max);
  return (
    <View
      accessible
      accessibilityRole="image"
      /* The truncated text is what is SHOWN; the announcement uses the real count, because "99+" is
         a layout compromise and a screen reader has no width limit. */
      accessibilityLabel={accessibilityLabel || badgeAnnouncement(count, label)}
      style={[styles.pill, {borderRadius: shape.full, backgroundColor: colors.error}, style]}>
      <Text style={[styles.label, {color: colors.onError}]}>{text}</Text>
    </View>
  );
}
