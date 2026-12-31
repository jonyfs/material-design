import React from 'react';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, ScrollView, StyleSheet, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {tintIcon} from '../tintIcon';

/**
 * Navigation drawer — a list of destinations in a rounded panel, with optional section headers.
 *
 * This is the PANEL only, not the modal scrim-and-slide behaviour. On the web the drawer was a
 * fixed-position overlay; RN has no position:fixed and no portal in the base library, so a modal
 * drawer is a Modal + Animated translate in your app. Rendered inline, this is the standard (always
 * visible) drawer for a tablet/desktop layout, and the body of a modal one.
 *
 * On the web the whole panel is ONE named `navigation` landmark (`accessibilityLabel`, else the headline, else "Navigation"), and each
 * section is a `group` named by its header: several identical unnamed landmarks are noise for a screen reader.
 *
 * Each item's active state is a full-width pill (secondary container) — the same indicator language
 * as the bar, stretched horizontally.
 */
export interface DrawerItem { key: string; label: string; icon?: React.ReactNode; badge?: React.ReactNode; }
export interface DrawerSection { header?: string; items: DrawerItem[]; }
export interface NavigationDrawerProps {
  sections?: DrawerSection[];
  activeKey?: string;
  onChange?: (key: string) => void;
  headline?: string;
  /** Names the navigation landmark. Defaults to the headline, else "Navigation". */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  /* `maxWidth: 360`, not `width: 360`. 360dp is M3's MAXIMUM for a standard drawer, and as a fixed width
     it ignored the column the drawer was placed in: all three templates that use it put it in a
     240–260px column, and the panel rendered at its full 360 over the main content, covering the page
     title. Filling the container and capping at the spec is what a drawer laid out by its parent means. */
  panel: {width: '100%', maxWidth: 360, paddingHorizontal: 12, paddingVertical: 12, alignSelf: 'stretch'},
  headline: {paddingHorizontal: 16, paddingVertical: 16},
  header: {paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8},
  item: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 28},
});

export function NavigationDrawer({sections = [], activeKey, onChange, headline, style, accessibilityLabel}: NavigationDrawerProps) {
  const {colors, shape, typescale} = useTheme();
  /* Roving focus across every section: one Tab stop, Up and Down move between destinations, Home and End jump to the
     ends. Sections are one list for focus, so the drawer behaves the same with one section or several. */
  const flat = sections.flatMap((s) => s.items);
  const roving = useRovingFocus(flat.length, {
    active: Math.max(0, flat.findIndex((it) => it.key === activeKey)),
    orientation: 'vertical',
  });
  return (
    <ScrollView accessibilityLabel={accessibilityLabel} {...webProps({role: 'navigation', 'aria-label': accessibilityLabel ?? headline ?? 'Navigation'})} style={[styles.panel, {backgroundColor: colors.surfaceContainerLow, borderRadius: shape.large}, style]}>
      {headline ? <Text style={[styles.headline, typescale.titleSmall, {color: colors.onSurfaceVariant}]}>{headline}</Text> : null}
      {sections.map((sec, si) => (
        <View key={si} accessibilityRole="tablist" {...webProps(sec.header ? {role: 'group', 'aria-label': sec.header} : {role: 'presentation'})}>
          {sec.header ? <Text style={[styles.header, typescale.titleSmall, {color: colors.onSurfaceVariant}]}>{sec.header}</Text> : null}
          {sec.items.map((it) => {
            const on = it.key === activeKey;
            return (
              <Pressable
                key={it.key}
                onPress={() => onChange?.(it.key)}
                {...roving(flat.indexOf(it))}
                accessibilityRole="tab"
                accessibilityState={{selected: on}}
                {...webProps({role: 'button', ...webAria({current: on ? 'page' : undefined})})}
                style={[styles.item, on ? {backgroundColor: colors.secondaryContainer} : null]}>
                {({pressed, hovered, focused}: PressState) => (<>
                <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={28} pressed={pressed} hovered={hovered} focused={focused} />
                {tintIcon(it.icon, on ? colors.onSecondaryContainer : colors.onSurfaceVariant)}
                <Text style={[typescale.labelLarge, {flex: 1, minWidth: 0, color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.label}</Text>
                {typeof it.badge === 'string' || typeof it.badge === 'number'
                  ? <Text style={[typescale.labelLarge, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.badge}</Text>
                  : it.badge}
                </>)}
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}
