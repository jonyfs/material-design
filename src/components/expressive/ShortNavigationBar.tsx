import React from 'react';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {tintIcon} from '../tintIcon';

/**
 * Short navigation bar (M3 Expressive) — icon and label on ONE line, so the bar is 64dp rather than
 * the baseline 80dp. Use it when vertical space is tight or the labels are one short word.
 * `arrangement="centered"` groups the items in the middle for three or fewer.
 *
 * Same safe-area caveat as NavigationBar: wrap with the bottom inset on device.
 */
export interface ShortNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }
export interface ShortNavigationBarProps {
  items?: ShortNavItem[];
  activeKey?: string;
  arrangement?: 'equal-weight' | 'centered';
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 8, gap: 4},
  /* `flexShrink` and a floor of 8dp padding are what let this survive a narrow bar. With a fixed 16dp
     inset and no shrink, four destinations on a 390px phone left 27px for a label — less than the
     shortest of them ("Home", 38px) — so every one truncated mid-word. Equal-weight also gave
     "Home" and "Projects" identical room; the label now shrinks to its share instead. */
  item: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 16, borderRadius: 9999},
  itemTight: {paddingHorizontal: 8, gap: 6},
  /* No `numberOfLines` clamp on the label. `flexShrink: 1` with an auto basis settles the box at
     exactly max-content, and `numberOfLines={1}` compiles in the web shim to
     `nowrap; overflow:hidden; text-overflow:ellipsis`, so box and text were identical to the pixel
     (44.24 / 44.24 measured) and any engine whose fallback metrics differ by a sub-pixel amount
     rendered "Busc…" on a bar with 138px of free room.

     A 2px `paddingHorizontal` allowance was tried first. It works — measured `padding: 0px 2px` on the
     rendered span, slack 0 → 3.99 — it simply RAISES the threshold instead of removing it, and 4px was
     not enough to absorb the divergence, so the raster still ellipsised. Removing the clamp eliminates
     the failure mode rather than moving it. `ExpressiveNavBar` is the proof: same zero slack, no clamp,
     resolves `text-overflow: clip`, and it is the only one of the three that ever rendered correctly.
     These labels are one short word by contract, so the clamp protected nothing.

     (An earlier version of this comment claimed padding does not reach `Text` through the shim. That
     was measured on a stale bundle and is false — `paddingHorizontal` translates correctly here.) */
  label: {flexShrink: 1},
});

export function ShortNavigationBar({items = [], activeKey, arrangement = 'equal-weight', onChange, style, accessibilityLabel}: ShortNavigationBarProps) {
  const {colors, typescale} = useTheme();
  const active = activeKey ?? items[0]?.key;
  /* Past four destinations the one-line form has no room for its labels at phone widths, whatever the
     padding. Tightening is the honest response — the alternative is a row of truncated words. */
  const tight = arrangement === 'equal-weight' && items.length > 3;
  return (
    <View accessibilityRole="tablist" {...webProps({role: 'navigation'})} accessibilityLabel={accessibilityLabel} style={[styles.bar, {backgroundColor: colors.surfaceContainer, justifyContent: arrangement === 'centered' ? 'center' : 'flex-start'}, style]}>
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Pressable
            key={it.key}
            onPress={() => onChange?.(it.key)}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            {...webProps({role: 'button', ...webAria({current: on ? 'page' : undefined})})}
            accessibilityLabel={it.label}
            style={[
              styles.item,
              tight ? styles.itemTight : null,
              arrangement === 'equal-weight' ? {flex: 1, minWidth: 0} : null,
              on ? {backgroundColor: colors.secondaryContainer} : null,
            ]}>
            {({pressed, hovered, focused}: PressState) => (<>
            <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={9999} pressed={pressed} hovered={hovered} focused={focused} />
            {tintIcon(on && it.activeIcon ? it.activeIcon : it.icon, on ? colors.onSecondaryContainer : colors.onSurfaceVariant)}
            <Text
              style={[typescale.labelLarge, styles.label, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>
              {it.label}
            </Text>
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}
