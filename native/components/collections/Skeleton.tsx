import React from 'react';
import {View, Animated, Easing, Platform, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';

/**
 * Placeholder geometry for content that is on its way.
 *
 * A skeleton is worth it only when it predicts the real layout. A grey block the size of the whole card
 * tells the user nothing a spinner would not; three text lines, a 40dp circle and a 16:9 rect that land
 * exactly where the name, the avatar and the photo will land make the arrival feel like a reveal instead
 * of a reflow. So the primitives here are shaped like content — `text`, `circle`, `rect` — rather than
 * offered as a generic box.
 *
 * The pulse is opacity only, 0.5 ↔ 1 over 1.6s, and it STOPS under reduced motion: an indefinitely
 * looping animation is exactly what that preference exists to turn off. A shimmer sweep was the other
 * option and was rejected because its gradient has to be tuned per surface colour, while an opacity pulse
 * over `surfaceContainerHighest` is correct in every palette and both modes.
 *
 * Accessibility: wrap a group of skeletons in ONE `SkeletonGroup`. It is the region that carries
 * `aria-busy` and the "Loading" name; the individual bars are hidden, because twelve bars each announcing
 * "loading" is noise, and none of them is content.
 */
export interface SkeletonProps {
  variant?: 'text' | 'circle' | 'rect';
  /** For `text`: how many lines. The last is drawn at 60% width, the way a paragraph actually ends. */
  lines?: number;
  width?: number | string;
  height?: number;
  /** For `rect`: width ÷ height, used when `height` is not given. */
  aspectRatio?: number;
  style?: object;
}

/* The preference is an external store, so it is read as one. The old version copied it into state
   from an effect (`setR(q.matches)` on mount), which renders once with the wrong answer and then again,
   and is what the React Compiler lint rejects (`set-state-in-effect`). `useSyncExternalStore` reads it
   during render, re-renders on change, and answers `false` on the server and on device. */
const reducedQuery = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
const subscribeReduced = (onChange: () => void) => {
  const q = reducedQuery();
  q?.addEventListener?.('change', onChange);
  return () => q?.removeEventListener?.('change', onChange);
};

function useReducedMotion() {
  return React.useSyncExternalStore(subscribeReduced, () => !!reducedQuery()?.matches, () => false);
}

function usePulse() {
  const reduced = useReducedMotion();
  const v = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (reduced) { v.setValue(0.75); return; }
    const ease = Easing.inOut(Easing.ease);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, {toValue: 0.5, duration: 800, easing: ease, useNativeDriver: true}),
      Animated.timing(v, {toValue: 1, duration: 800, easing: ease, useNativeDriver: true}),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduced]);
  return v;
}

/* Typed, because a strict consumer reads `shared || own` as an Animated.Value: an untyped
   `createContext(null)` infers `null` forever and makes the shared pulse unusable. */
const PulseContext = React.createContext<Animated.Value | null>(null);

export function Skeleton({variant = 'text', lines = 1, width, height, aspectRatio = 16 / 9, style}: SkeletonProps) {
  const {colors, shape} = useTheme();
  const shared = React.useContext(PulseContext);
  const own = usePulse();
  const opacity = shared || own;
  const fill = {backgroundColor: colors.surfaceContainerHighest};
  /* `as const` keeps the literals literal: inferred, `importantForAccessibility` widens to `string` and
     the spread no longer fits a View under `strict`. (No `ViewProps` import: nothing here may name
     'react-native' directly — see rn.jsx.) */
  const hide = {accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const, 'aria-hidden': true as const};

  if (variant === 'circle') {
    const d = typeof width === 'number' ? width : 40;
    return <Animated.View {...hide} style={[fill, {width: d, height: d, borderRadius: d / 2, opacity}, style]} />;
  }
  if (variant === 'rect') {
    const h = height ?? (typeof width === 'number' ? width / aspectRatio : undefined);
    return (
      <Animated.View
        {...hide}
        style={[fill, {width: width ?? '100%', borderRadius: shape.medium, opacity}, h ? {height: h} : {aspectRatio}, style]}
      />
    );
  }
  return (
    <View {...hide} style={[styles.lines, {width: width ?? '100%'}, style]}>
      {Array.from({length: lines}, (_, i) => (
        <Animated.View
          key={i}
          style={[fill, {height: height ?? 12, borderRadius: shape.extraSmall, opacity,
            width: lines > 1 && i === lines - 1 ? '60%' : '100%'}]}
        />
      ))}
    </View>
  );
}

export interface SkeletonGroupProps {
  /** Announced name for the region. */
  label?: string;
  children?: React.ReactNode;
  style?: object;
}

/** The one element a screen reader hears: a busy region. Children share a single pulse, so a dozen bars
 *  breathe together instead of drifting out of phase, which reads as flicker. */
export function SkeletonGroup({label = 'Loading', children, style}: SkeletonGroupProps) {
  const pulse = usePulse();
  return (
    <PulseContext.Provider value={pulse}>
      <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{busy: true}} aria-busy style={style}>
        {children}
      </View>
    </PulseContext.Provider>
  );
}

const styles = StyleSheet.create({
  lines: {gap: 8},
});
