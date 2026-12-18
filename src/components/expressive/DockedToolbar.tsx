import React from 'react';
import {View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * Docked toolbar (M3 Expressive) — the component that DEPRECATES BottomAppBar: a full-width bar of
 * actions docked to an edge, flat on a surface container, no cutout and no mandated FAB.
 * FlexibleBottomAppBar is the same idea sized and arranged by prop.
 *
 * Same edge-positioning caveat as the nav bar: not self-positioning, so add the safe-area inset and
 * keep it outside the ScrollView.
 */
export interface DockedToolbarProps { children?: React.ReactNode; vibrant?: boolean; style?: object; }
export interface FlexibleBottomAppBarProps {
  children?: React.ReactNode;
  fab?: React.ReactNode;
  arrangement?: 'spaced' | 'centered' | 'start';
  height?: 'medium' | 'large';
  style?: object;
}

const styles = StyleSheet.create({
  docked: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 8, minHeight: 64, paddingHorizontal: 12, paddingVertical: 8},
  flex: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16},
});

export function DockedToolbar({children, vibrant = false, style}: DockedToolbarProps) {
  const {colors, shape} = useTheme();
  return (
    <View
      accessibilityRole="toolbar"
      style={[styles.docked, {backgroundColor: vibrant ? colors.primaryContainer : colors.surfaceContainer, borderTopLeftRadius: shape.large, borderTopRightRadius: shape.large}, style]}>
      {children}
    </View>
  );
}

export function FlexibleBottomAppBar({children, fab, arrangement = 'spaced', height = 'medium', style}: FlexibleBottomAppBarProps) {
  const {colors} = useTheme();
  const justify = arrangement === 'spaced' ? 'space-between' : arrangement === 'centered' ? 'center' : 'flex-start';
  return (
    <View accessibilityRole="toolbar" style={[styles.flex, {minHeight: height === 'large' ? 88 : 64, backgroundColor: colors.surfaceContainer}, style]}>
      <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: justify}}>{children}</View>
      {fab}
    </View>
  );
}
