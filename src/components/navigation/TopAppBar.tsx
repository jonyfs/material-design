import React from 'react';
import {Animated, View, Text, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {useMotionValue} from '../useMotionValue';
import {webProps} from '../../webStyle';

/**
 * Top app bar — small, center-aligned, medium and large.
 *
 * Four variants, one real difference: how much vertical room the title gets, and therefore how much
 * emphasis. Small (64dp) and center-aligned (64dp) put the title on the same row as the icons; medium
 * (112dp) and large (152dp) drop it to a second row where it takes headline type. Choosing large for a
 * short title wastes a third of a phone screen, which is why the variant is explicit rather than
 * derived from the string length.
 *
 * The `scrolled` prop is the one piece of state the bar owns, and it exists because M3 replaced the
 * shadow with a tonal shift: at rest the bar sits on `surface` and is indistinguishable from the page,
 * and only once content has moved under it does it take `surfaceContainer` to separate. Wiring it to a
 * scroll offset is the caller's job; defaulting it to `true` produces a bar that always looks scrolled,
 * which is the tonal equivalent of a permanent drop shadow. The shift fades (`standardDefaultEffects`), also
 * under reduced motion: a colour travels no distance.
 *
 * `role="header"` maps to `heading` in the web shim, so the title is a landmark rather than a styled
 * string, and the leading/trailing slots take nodes so the caller supplies real IconButtons with their
 * own labels rather than this component inventing them.
 */
export interface TopAppBarProps {
  variant?: 'small' | 'center' | 'medium' | 'large';
  title?: string;
  /** The title's heading level on the web, 1 by default. Lower it when the screen has its own page heading. A device announces a heading without a level. */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Usually a navigation IconButton — back or menu. */
  leading?: React.ReactNode;
  /** Action IconButtons, right-aligned. */
  trailing?: React.ReactNode;
  /** Content has scrolled under the bar: takes `surfaceContainer` instead of `surface`. */
  scrolled?: boolean;
  style?: object;
}

const HEIGHT = {small: 64, center: 64, medium: 112, large: 152};

const styles = StyleSheet.create({
  bar: {paddingHorizontal: 4},
  row: {height: 64, flexDirection: 'row', alignItems: 'center', gap: 4},
  slot: {minWidth: 48, flexDirection: 'row', alignItems: 'center', gap: 4},
  slotEnd: {justifyContent: 'flex-end'},
  slotInner: {flexDirection: 'row', alignItems: 'center', gap: 4},
  inlineTitle: {flex: 1, paddingHorizontal: 12},
  centerTitle: {flex: 1, paddingHorizontal: 12, textAlign: 'center'},
  stackedTitle: {paddingHorizontal: 16, paddingBottom: 24},
});

export function TopAppBar({
  variant = 'small', title, titleLevel, leading, trailing, scrolled = false, style,
}: TopAppBarProps) {
  const {colors, motion, typescale} = useTheme();
  const stacked = variant === 'medium' || variant === 'large';
  const tint = useMotionValue(scrolled ? 1 : 0, {spring: motion.spring.standardDefaultEffects, kind: 'effects'});
  const bg = tint.interpolate({inputRange: [0, 1], outputRange: [colors.surface, colors.surfaceContainer], extrapolate: 'clamp'});
  /* Center variant: the title is centred on the BAR, not between the slots. The slots are content-sized, so one
     leading icon and two trailing ones would push a flex-centred title half the difference off centre. Both slots
     take the width of the wider one, measured on their contents (not on the slot itself, which would then never
     shrink back). The contents are measured in every variant: react-native-web starts observing a view only if it
     has an onLayout at mount, so a bar that mounts as `small` and turns `center` would otherwise never measure. */
  const center = variant === 'center';
  const heading = {accessibilityRole: 'header' as const, ...(titleLevel ? webProps({'aria-level': titleLevel}) : null)};
  const [lead, setLead] = React.useState(0);
  const [trail, setTrail] = React.useState(0);
  const side = center ? {minWidth: Math.max(48, lead, trail)} : null;
  const width = (set: (w: number) => void) =>
    (e: {nativeEvent: {layout: {width: number}}}) => set(Math.ceil(e.nativeEvent.layout.width));

  return (
    <Animated.View style={[styles.bar, {minHeight: HEIGHT[variant], backgroundColor: bg}, style]}>
      <View style={styles.row}>
        <View style={[styles.slot, side]}><View onLayout={width(setLead)} style={styles.slotInner}>{leading}</View></View>
        {!stacked && title ? (
          <Text
            {...heading}
            numberOfLines={1}
            style={[
              typescale.titleLarge,
              center ? styles.centerTitle : styles.inlineTitle,
              {color: colors.onSurface},
            ]}>
            {title}
          </Text>
        ) : (
          <View style={{flex: 1}} />
        )}
        <View style={[styles.slot, styles.slotEnd, side]}><View onLayout={width(setTrail)} style={styles.slotInner}>{trailing}</View></View>
      </View>
      {stacked && title ? (
        <Text
          {...heading}
          numberOfLines={2}
          style={[
            variant === 'large' ? typescale.headlineMedium : typescale.headlineSmall,
            styles.stackedTitle,
            {color: colors.onSurface},
          ]}>
          {title}
        </Text>
      ) : null}
    </Animated.View>
  );
}
