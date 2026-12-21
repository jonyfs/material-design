import React from 'react';
import {Animated, View, Text, StyleSheet, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {useMotionValue} from '../useMotionValue';
import {
  collapseFraction, barHeight, expandedTitleOpacity, collapsedTitleOpacity, collapseStage, collapseTracks, FLEXIBLE_HEIGHTS,
} from './appBarCollapse.js';

/**
 * Medium and Large flexible top app bars (M3 Expressive): a bar that starts tall with a headline title
 * and collapses into a 64dp bar with a small title as the content scrolls.
 *
 * The bar owns no scroll state. `scrollOffset` is the content's vertical offset, wired by the caller from
 * `onScroll` of its own ScrollView. Because the collapse is a pure function of that offset the bar can
 * never disagree with the content.
 *
 * Pass an `Animated.Value` driven by `Animated.event` for content that scrolls: the height and the
 * cross-fade follow it without rendering this component, which renders only where a title or the tint changes over.
 * Use `useNativeDriver: false`: the height is layout, which the native driver cannot animate. A number
 * works too, and renders the bar each time it changes.
 *
 * Only one title is exposed to assistive technology at a time: the headline title is hidden from the
 * accessibility tree as soon as the small one takes over, so a screen reader never reads the heading
 * twice. Under reduced motion the cross-fade becomes a single swap at the midpoint.
 *
 * Fully collapsed, the bar fades to `surfaceContainer`, the same tonal shift TopAppBar uses for `scrolled`.
 */
export interface FlexibleTopAppBarProps {
  variant?: 'medium' | 'large';
  title: string;
  /** Vertical scroll offset of the content under the bar, in dp. 0 is fully expanded. An `Animated.Value` (JS driver) follows the scroll without rendering the bar on every frame. */
  scrollOffset?: number | Animated.Value;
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
  small: {flex: 1, minWidth: 0, paddingHorizontal: 12},
  big: {position: 'absolute', start: 16, end: 16, bottom: 20},
});

/** The value's current number. React Native has no public way to read one without stopping it. */
const read = (v: Animated.Value): number => (v as unknown as {__getValue: () => number}).__getValue();

/** The stage of an offset, number or animated. For an animated one it is state, set only when the stage changes. */
function useStage(offset: number | Animated.Value, range: number) {
  const now = () => collapseStage(collapseFraction(typeof offset === 'number' ? offset : read(offset), range));
  const [, render] = React.useReducer((n: number) => n + 1, 0);
  const stage = now();
  const shown = React.useRef(stage);
  shown.current = stage;
  React.useEffect(() => {
    if (typeof offset === 'number') return undefined;
    const check = (v: number) => {
      const next = collapseStage(collapseFraction(v, range));
      if (next === shown.current) return;
      shown.current = next;
      render();
    };
    const id = offset.addListener(({value}) => check(value));
    check(read(offset)); // it may have moved between the render and this effect
    return () => offset.removeListener(id);
  }, [offset, range]);
  return stage;
}

type Drawn = number | Animated.AnimatedInterpolation<number>;

export function FlexibleTopAppBar({variant = 'large', title, scrollOffset = 0, leading, trailing, style}: FlexibleTopAppBarProps) {
  const {colors, motion, typescale} = useTheme();
  const reduced = useReducedMotion();
  const {expanded, collapsed} = FLEXIBLE_HEIGHTS[variant];
  const stage = useStage(scrollOffset, expanded - collapsed);
  const hideBig = stage !== 'expanded';
  const hideSmall = stage === 'expanded';
  let look: {height: Drawn; big: Drawn; small: Drawn};
  if (typeof scrollOffset === 'number') {
    const f = collapseFraction(scrollOffset, expanded - collapsed);
    look = {height: barHeight(variant, f), big: expandedTitleOpacity(f), small: collapsedTitleOpacity(f)};
  } else {
    const t = collapseTracks(variant);
    look = {height: scrollOffset.interpolate(t.height), big: scrollOffset.interpolate(t.expandedOpacity), small: scrollOffset.interpolate(t.collapsedOpacity)};
  }
  /* Reduced motion: no cross-fade, one swap where the exposed title changes. */
  if (reduced) look = {...look, big: hideBig ? 0 : 1, small: hideSmall ? 0 : 1};
  const tint = useMotionValue(stage === 'collapsed' ? 1 : 0, {spring: motion.spring.standardDefaultEffects, kind: 'effects'});
  const bg = tint.interpolate({inputRange: [0, 1], outputRange: [colors.surface, colors.surfaceContainer], extrapolate: 'clamp'});
  const hide = (hidden: boolean) => (hidden ? {'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const} : {});

  return (
    <Animated.View style={[styles.bar, {height: look.height, backgroundColor: bg}, style]}>
      <View style={styles.row}>
        <View style={styles.slot}>{leading}</View>
        {/* The opacity is on a wrapper: `Animated.Text` is React Native's own Text, without the theme's typeface. */}
        <Animated.View {...hide(hideSmall)} style={[styles.small, {opacity: look.small}]}>
          <Text accessibilityRole="header" numberOfLines={1} style={[typescale.titleLarge, {color: colors.onSurface}]}>{title}</Text>
        </Animated.View>
        <View style={styles.slot}>{trailing}</View>
      </View>
      <Animated.View pointerEvents="none" {...hide(hideBig)} style={[styles.big, {opacity: look.big}]}>
        <Text
          accessibilityRole="header"
          numberOfLines={variant === 'large' ? 2 : 1}
          style={[variant === 'large' ? typescale.headlineMedium : typescale.headlineSmall, {color: colors.onSurface}]}>
          {title}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Convenience wrappers so call sites read like the Compose names. */
export const MediumFlexibleTopAppBar = (p: Omit<FlexibleTopAppBarProps, 'variant'>) => <FlexibleTopAppBar {...p} variant="medium" />;
export const LargeFlexibleTopAppBar = (p: Omit<FlexibleTopAppBarProps, 'variant'>) => <FlexibleTopAppBar {...p} variant="large" />;
