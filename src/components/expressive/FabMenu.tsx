import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {Fab} from '../buttons/Fab';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';

/**
 * FAB menu (M3 Expressive) — a FAB that opens into a stack of labelled action buttons above it, and
 * morphs its icon to a close affordance. The stack is rendered inline above the FAB here; in your
 * app place the whole thing absolute in a screen-filling container (RN has no position:fixed).
 *
 * Each item is a small extended FAB (label + icon). Opening staggers them in on device with a spring;
 * here they appear together, which the readme notes as a shim simplification.
 */
export interface FabMenuItem { key: string; label: string; icon: React.ReactNode; onPress?: () => void; }
export interface FabMenuProps {
  items?: FabMenuItem[];
  open?: boolean;
  icon?: React.ReactNode;
  closeIcon?: React.ReactNode;
  onToggle?: () => void;
  /** Accessible names of the trigger while closed and while open. */
  openLabel?: string;
  closeLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  wrap: {alignItems: 'flex-end', gap: 12, alignSelf: 'flex-start'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 12},
  /* minHeight, not height: at large text sizes the label grows the pill instead of overflowing it. */
  pill: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: 20, borderRadius: 16},
});

export function FabMenu({items = [], open = false, icon, closeIcon, onToggle, openLabel = 'Open menu', closeLabel = 'Close menu', style}: FabMenuProps) {
  const {colors, elevation, typescale} = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      {open ? items.map((it) => (
        <Pressable key={it.key} onPress={it.onPress} accessibilityRole="button" accessibilityLabel={it.label}
          style={[styles.pill, {backgroundColor: colors.surfaceContainerHigh}, elevation.level2]}>
          {it.icon}
          <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{it.label}</Text>
        </Pressable>
      )) : null}
      <Fab icon={open && closeIcon ? closeIcon : icon} {...(onToggle ? {onPress: onToggle} : {})} accessibilityLabel={open ? closeLabel : openLabel} {...webProps(webAria({haspopup: 'menu', expanded: open}))} />
    </View>
  );
}
