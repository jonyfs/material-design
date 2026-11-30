import React from 'react';
import {View, Text, StyleSheet, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {
  collapseFraction, barHeight, expandedTitleOpacity, collapsedTitleOpacity, exposedTitle, FLEXIBLE_HEIGHTS,
} from './appBarCollapse.js';

/**
 * Medium and Large flexible top app bars (M3 Expressive): a bar that starts tall with a headline title
 * and collapses into a 64dp bar with a small title as the content scrolls.
 *
 * The bar owns no scroll state. `scrollOffset` is the content's vertical offset, so the caller wires
 * `onScroll` of its own ScrollView to a state value and passes it in. Because the collapse is a pure
 * function of that number the bar can never disagree with the content, and a story control that sets
 * the offset visibly collapses it.
 *
 * Only one title is exposed to assistive technology at a time: the headline title is hidden from the
 * accessibility tree as soon as the small one takes over, so a screen reader never reads the heading
 * twice. Under reduced motion the cross-fade becomes a single swap at the midpoint.
 *
 * Fully collapsed, the bar takes `surfaceContainer`, the same tonal shift TopAppBar uses for `scrolled`.
 */
export interface FlexibleTopAppBarProps {
  variant?: 'medium' | 'large';
  title: string;
  /** Vertical scroll offset of the content under the bar, in dp. 0 is fully expanded. */
  scrollOffset?: number;
  /** Usually a navigation IconButton. */
  leading?: React.ReactNode;
  /** Action IconButtons. */
  trailing?: React.ReactNode;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {paddingHorizontal: 4, overflow: 'hidden'},
  row: {height: 64, flexDirection: 'row', alignItems: 'center', gap: 4},
  slot: {minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: 4},
  small: {flex: 1, paddingHorizontal: 12},
  big: {position: 'absolute', start: 16, end: 16, bottom: 20},
});

/** What the cross-fade does for a given fraction: smooth normally, a single swap at the midpoint when motion is reduced. */
function fade(reduced: boolean, value: number): number {
  return reduced ? (value > 0 ? 1 : 0) : value;
}

export function FlexibleTopAppBar({variant = 'large', title, scrollOffset = 0, leading, trailing, style}: FlexibleTopAppBarProps) {
  const {colors, typescale} = useTheme();
  const reduced = useReducedMotion();
  const {expanded, collapsed} = FLEXIBLE_HEIGHTS[variant];
  const f = collapseFraction(scrollOffset, expanded - collapsed);
  const big = expandedTitleOpacity(f);
  const small = collapsedTitleOpacity(f);
  const exposed = exposedTitle(f);
  const hideBig = exposed !== 'expanded';
  const hideSmall = exposed !== 'collapsed';
  const bg = f >= 1 ? colors.surfaceContainer : colors.surface;
  const hide = (hidden: boolean) => (hidden ? {'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const} : {});

  return (
    <View style={[styles.bar, {height: barHeight(variant, f), backgroundColor: bg}, style]}>
      <View style={styles.row}>
        <View style={styles.slot}>{leading}</View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          {...hide(hideSmall)}
          style={[typescale.titleLarge, styles.small, {color: colors.onSurface, opacity: fade(reduced, small)}]}>
          {title}
        </Text>
        <View style={styles.slot}>{trailing}</View>
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={variant === 'large' ? 2 : 1}
        pointerEvents="none"
        {...hide(hideBig)}
        style={[variant === 'large' ? typescale.headlineMedium : typescale.headlineSmall, styles.big, {color: colors.onSurface, opacity: fade(reduced, big)}]}>
        {title}
      </Text>
    </View>
  );
}

/** Convenience wrappers so call sites read like the Compose names. */
export const MediumFlexibleTopAppBar = (p: Omit<FlexibleTopAppBarProps, 'variant'>) => <FlexibleTopAppBar {...p} variant="medium" />;
export const LargeFlexibleTopAppBar = (p: Omit<FlexibleTopAppBarProps, 'variant'>) => <FlexibleTopAppBar {...p} variant="large" />;
