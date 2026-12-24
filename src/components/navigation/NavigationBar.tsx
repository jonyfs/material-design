import React from 'react';
import {View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {spaceKeyHandler} from '../forms/space-key.js';
import {useTheme} from '../../theme/ThemeContext';
import {tintIcon} from '../tintIcon';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {navItemLabel} from './navCopy';

/**
 * Bottom navigation bar — 3–5 top-level destinations.
 *
 * The active item carries a pill-shaped indicator behind its icon (secondary container) and switches
 * to the filled icon variant. On device this bar must sit above the home indicator: it is NOT
 * self-positioning, so wrap it with the safe-area bottom inset in your app — RN has no env(safe-area)
 * in the base library.
 *
 * Destinations take React nodes for icon and activeIcon rather than names, so the caller controls the
 * filled/outlined pairing — RN cannot reach the FILL axis to derive it.
 */
export interface NavDestination { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; /** What the badge says in the accessible name, e.g. '3 new'. Derived from a `Badge` element's `count` and `label` when omitted; '' leaves it out. */ badgeLabel?: string; }
export interface NavigationBarProps {
  destinations?: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', minHeight: 80, paddingTop: 12, paddingBottom: 16},
  /* `minWidth: 0` so the label can shrink inside its share rather than forcing the item wider than
     its flex basis, and 4dp of inset so a long label ends at a gap instead of against its neighbour.
     Stacked labels have the full item width, so this is headroom rather than a rescue. */
  item: {flex: 1, minWidth: 0, flexDirection: 'column-reverse', justifyContent: 'flex-end', alignItems: 'center', gap: 4, paddingHorizontal: 4},
  pill: {width: 64, height: 32, alignItems: 'center', justifyContent: 'center'},
});

export function NavigationBar({destinations = [], activeKey, onChange, style, accessibilityLabel}: NavigationBarProps) {
  const {colors, shape, typescale} = useTheme();
  const active = activeKey ?? destinations[0]?.key;
  /* Roving focus: one Tab stop for the bar, Left and Right (mirrored in RTL) move between destinations, Home and
     End jump to the ends. Focus only moves; Enter (Pressable) and Space (below) activate. */
  const roving = useRovingFocus(destinations.length, {
    active: Math.max(0, destinations.findIndex((d) => d.key === active)),
    orientation: 'horizontal',
  });

  return (
    <View accessibilityRole="tablist" {...webProps({role: 'navigation'})} accessibilityLabel={accessibilityLabel} style={[styles.bar, {backgroundColor: colors.surfaceContainer}, style]}>
      {destinations.map((d, i) => {
        const on = d.key === active;
        const r = roving(i);
        return (
          <Pressable
            key={d.key}
            onPress={() => onChange?.(d.key)}
            {...r}
            /* Space activates on the web (Pressable only does Enter for these roles). Composed after the roving handler so
               arrow keys keep working. */
            onKeyDown={(e: any) => {
              spaceKeyHandler(() => onChange?.(d.key))(e);
              r.onKeyDown(e);
            }}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            /* Native keeps tablist/tab. On the web this bar navigates instead of switching panels, and a tablist
               promises arrow-key behaviour it does not have, so web gets a nav landmark and aria-current="page". */
            {...webProps({role: 'button', ...webAria({current: on ? 'page' : undefined})})}
            accessibilityLabel={navItemLabel(d.label, d.badge, d.badgeLabel)}
            style={styles.item}>
            {({pressed, hovered, focused}: PressState) => (<>
            {/* The label comes first in the DOM and `column-reverse` draws it below the pill, so the visible text reads "Label 3" and the accessible name "Label, 3 new" contains it (WCAG 2.5.3). */}
            {/* No `numberOfLines` clamp: it compiles to `text-overflow: ellipsis` on a box that
                flex-shrink settles at exactly content width, so a sub-pixel metric difference
                truncated a label that fits. A 2px padding allowance raises that threshold (slack
                0 → 4, measured) but does not remove it; dropping the clamp does. One short word
                by contract — the clamp bought nothing. */}
            <Text style={[typescale.labelMedium, {color: on ? colors.onSurface : colors.onSurfaceVariant}]}>{d.label}</Text>
            {/* Why this empty node exists: the badge count is drawn right after the label with no whitespace between them, so the
                visible text reads "Home3" to a name-in-label check (axe label-content-name-mismatch, WCAG 2.5.3) and the accessible name
                "Home, 3 new" does not contain it. This absolute, empty Text puts the space back ("Home 3"); it takes no room and is not
                announced. Measured with axe 4.14: removing it brings the violation back. */}
            {d.badge ? <Text style={{position: 'absolute'}}>{' '}</Text> : null}
            <View style={[styles.pill, {borderRadius: shape.full}, on ? {backgroundColor: colors.secondaryContainer} : null]}>
              <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
              {tintIcon(on && d.activeIcon ? d.activeIcon : d.icon, on ? colors.onSecondaryContainer : colors.onSurfaceVariant, 24)}
              {d.badge ? <View style={{position: 'absolute', top: 2, end: 12}}>{d.badge}</View> : null}
            </View>
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}
