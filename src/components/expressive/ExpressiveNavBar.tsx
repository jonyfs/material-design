import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {StateLayer} from '../StateLayer';
import {tintIcon} from '../tintIcon';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * Expressive navigation bar — the vibrant treatment of the bottom bar, where the active pill takes
 * the primary colour rather than the secondary container, for a louder, more branded feel. Same
 * destination shape and safe-area caveat as NavigationBar; this is the emphasis variant, not a
 * replacement.
 */
export interface ExpressiveNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }
export interface ExpressiveNavBarProps {
  destinations?: ExpressiveNavItem[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', minHeight: 80, paddingTop: 12, paddingBottom: 16},
  item: {flex: 1, alignItems: 'center', gap: 4},
  pill: {width: 64, height: 32, alignItems: 'center', justifyContent: 'center'},
});

export function ExpressiveNavBar({destinations = [], activeKey, onChange, style, accessibilityLabel}: ExpressiveNavBarProps) {
  const {colors, shape, typescale} = useTheme();
  const active = activeKey ?? destinations[0]?.key;
  return (
    <View accessibilityRole="tablist" {...webProps({role: 'navigation'})} accessibilityLabel={accessibilityLabel} style={[styles.bar, {backgroundColor: colors.surfaceContainer}, style]}>
      {destinations.map((d) => {
        const on = d.key === active;
        return (
          <Pressable key={d.key} onPress={() => onChange?.(d.key)} accessibilityRole="tab" accessibilityState={{selected: on}} {...webProps({role: 'button', ...webAria({current: on ? 'page' : undefined})})} accessibilityLabel={d.label} style={styles.item}>
            {({pressed, hovered, focused}: PressState) => (<>
            <View style={[styles.pill, {borderRadius: shape.full}, on ? {backgroundColor: colors.primary} : null]}>
              <StateLayer color={on ? colors.onPrimary : colors.onSurface} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
              {tintIcon(on && d.activeIcon ? d.activeIcon : d.icon, on ? colors.onPrimary : colors.onSurfaceVariant, 24)}
            </View>
            <Text style={[typescale.labelMedium, {color: on ? colors.primary : colors.onSurfaceVariant}]}>{d.label}</Text>
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}
