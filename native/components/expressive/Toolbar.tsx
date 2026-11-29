import React from 'react';
import {View, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeProvider.jsx';

/**
 * Floating toolbar (M3 Expressive) — a pill of actions that floats over scrolling content, standard
 * or vibrant. The floating counterpart to DockedToolbar. ToolbarDivider is a thin vertical rule for
 * grouping actions within it.
 *
 * Floating means absolute in your layout, outside the ScrollView, offset by the safe-area inset —
 * the same placement rule as the FAB, for the same reason (no position:fixed).
 */
export interface ToolbarProps { children?: React.ReactNode; vibrant?: boolean; style?: object; }

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', gap: 4, height: 64, paddingHorizontal: 12, borderRadius: 9999, alignSelf: 'flex-start'},
  divider: {width: 1, height: 24, marginHorizontal: 4},
});

export function Toolbar({children, vibrant = false, style}: ToolbarProps) {
  const {colors, elevation} = useTheme();
  return (
    <View
      accessibilityRole="toolbar"
      style={[styles.bar, {backgroundColor: vibrant ? colors.primaryContainer : colors.surfaceContainer}, elevation.level3, style]}>
      {children}
    </View>
  );
}

export function ToolbarDivider({style}: {style?: object}) {
  const {colors} = useTheme();
  return <View style={[styles.divider, {backgroundColor: colors.outlineVariant}, style]} />;
}
