import React from 'react';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import {useTheme} from '../../theme/ThemeContext';
import {tintIcon} from '../tintIcon';

/**
 * Wide navigation rail (M3 Expressive) — the expanded-window counterpart to the bar. Collapsed it is
 * a 96dp icon rail; expanded it is 260dp with labels beside the icons and an optional header (a menu
 * button, a FAB). This is what Expressive wants on tablet and desktop instead of stretching a bottom
 * bar across the width.
 *
 * The modal variant (ModalWideNavigationRail) slides over content on a scrim; here it renders inline
 * as the expanded rail — the sliding is a Modal + Animated translate in your app, because RN has no
 * position:fixed or portal in the base library.
 */
export interface RailItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; }
export interface WideNavigationRailProps {
  items?: RailItem[];
  activeKey?: string;
  expanded?: boolean;
  header?: React.ReactNode;
  onChange?: (key: string) => void;
  style?: object;
}

const styles = StyleSheet.create({
  rail: {paddingVertical: 20, paddingHorizontal: 12, gap: 12, alignSelf: 'flex-start'},
  header: {minHeight: 48, justifyContent: 'center', paddingHorizontal: 8},
  items: {gap: 4},
});

export function WideNavigationRail({items = [], activeKey, expanded = false, header, onChange, style}: WideNavigationRailProps) {
  const {colors, shape, typescale} = useTheme();
  const active = activeKey ?? items[0]?.key;
  /* Roving focus: one Tab stop, Up and Down move between destinations, Home and End jump to the ends. Focus only
     moves; Enter (Pressable) and Space (below) activate. */
  const roving = useRovingFocus(items.length, {
    active: Math.max(0, items.findIndex((it) => it.key === active)),
    orientation: 'vertical',
  });
  return (
    <View style={[styles.rail, {width: expanded ? 260 : 96, backgroundColor: colors.surface}, style]}>
      {header ? <View style={styles.header}>{header}</View> : null}
      <View accessibilityRole="tablist" {...webProps({role: 'navigation'})} style={styles.items}>
        {items.map((it, i) => {
          const on = it.key === active;
          const r = roving(i);
          const itemStyle = expanded
            ? {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 56, paddingHorizontal: 16, borderRadius: shape.full}
            : {alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, minHeight: 64, borderRadius: shape.large};
          return (
            <Pressable
              key={it.key}
              onPress={() => onChange?.(it.key)}
              {...r}
              /* Space activates on the web (Pressable only does Enter for these roles). Composed after the roving handler so
                 arrow keys keep working. */
              onKeyDown={(e: any) => {
                spaceKeyHandler(() => onChange?.(it.key))(e);
                r.onKeyDown(e);
              }}
              accessibilityRole="tab"
              accessibilityState={{selected: on}}
              {...webProps({role: 'button', ...webAria({current: on ? 'page' : undefined})})}
              accessibilityLabel={it.label}
              style={[itemStyle, on ? {backgroundColor: colors.secondaryContainer} : null]}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={expanded ? shape.full : shape.large} pressed={pressed} hovered={hovered} focused={focused} />
              {tintIcon(on && it.activeIcon ? it.activeIcon : it.icon, on ? colors.onSecondaryContainer : colors.onSurfaceVariant)}
              <Text style={[expanded ? typescale.labelLarge : typescale.labelMedium, expanded ? {flex: 1} : null, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.label}</Text>
              {expanded && it.badge ? it.badge : null}
              </>)}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const ModalWideNavigationRail = (p: WideNavigationRailProps) => <WideNavigationRail {...p} expanded />;
