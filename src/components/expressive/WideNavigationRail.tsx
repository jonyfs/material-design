import React from 'react';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import {useTheme} from '../../theme/ThemeContext';
import {tintIcon} from '../tintIcon';
import {navItemLabel} from '../navigation/navCopy';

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
export interface RailItem {
  key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode;
  /** What the badge says in the accessible name, e.g. '3 new'. Derived from a `Badge` element's `count` and `label` when omitted; '' leaves it out. */
  badgeLabel?: string;
}
export interface WideNavigationRailProps {
  items?: RailItem[];
  activeKey?: string;
  expanded?: boolean;
  header?: React.ReactNode;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  rail: {paddingVertical: 20, paddingHorizontal: 12, gap: 12, alignSelf: 'flex-start'},
  header: {minHeight: 48, justifyContent: 'center', paddingHorizontal: 8},
  items: {gap: 4},
});

export function WideNavigationRail({items = [], activeKey, expanded = false, header, onChange, style, accessibilityLabel}: WideNavigationRailProps) {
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
      <View accessibilityRole="tablist" {...webProps({role: 'navigation'})} accessibilityLabel={accessibilityLabel} style={styles.items}>
        {items.map((it, i) => {
          const on = it.key === active;
          const r = roving(i);
          const itemStyle = expanded
            ? {flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 56, paddingHorizontal: 16, borderRadius: shape.full}
            /* Collapsed, the label comes first in the DOM and `column-reverse` draws it below the icon, so the visible text reads
               "Inbox 3" and the accessible name "Inbox, 3 new" contains it (WCAG 2.5.3), as NavigationBar does. */
            : {flexDirection: 'column-reverse' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, minHeight: 64, borderRadius: shape.large};
          const icon = tintIcon(on && it.activeIcon ? it.activeIcon : it.icon, on ? colors.onSecondaryContainer : colors.onSurfaceVariant);
          const label = <Text style={[expanded ? typescale.labelLarge : typescale.labelMedium, expanded ? {flex: 1} : null, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.label}</Text>;
          /* An empty absolute Text keeps a space between the label and the badge count, so the visible text is "Inbox 3", not "Inbox3". */
          const gap = it.badge ? <Text style={{position: 'absolute'}}>{' '}</Text> : null;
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
              accessibilityLabel={navItemLabel(it.label, it.badge, it.badgeLabel)}
              style={[itemStyle, on ? {backgroundColor: colors.secondaryContainer} : null]}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={expanded ? shape.full : shape.large} pressed={pressed} hovered={hovered} focused={focused} />
              {expanded ? (<>{icon}{label}{gap}{it.badge ?? null}</>) : (<>
                {label}
                {gap}
                {/* The collapsed rail has no room beside the label, so the badge is pinned to the icon's top end, where M3 puts it. */}
                <View>
                  {icon}
                  {it.badge ? <View style={{position: 'absolute', top: -2, end: -8}}>{it.badge}</View> : null}
                </View>
              </>)}
              </>)}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const ModalWideNavigationRail = (p: WideNavigationRailProps) => <WideNavigationRail {...p} expanded />;
