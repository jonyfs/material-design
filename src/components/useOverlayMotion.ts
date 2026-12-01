import React from 'react';
import {Animated, Platform, useReducedMotion} from '../rn';
import {overlayDurations} from './overlayDurations.js';

/**
 * Presence for an overlay that is mounted only while open. `mounted` stays true through the exit so the
 * surface can leave instead of vanishing; `progress` runs 0 to 1 (enter) and back (exit) on the motion
 * duration tokens. An overlay that is already open at first render does not animate in. With reduced
 * motion there is no animation at all: `progress` jumps and `mounted` follows `open` immediately.
 *
 * `fade` and `rise(px)` are ready-made styles: opacity, and opacity plus a vertical slide from `px` away.
 */
/* react-native-web has no native driver: it warns and falls back to JS. Device builds animate opacity and transform natively. */
const native = Platform.OS !== 'web';

export function useOverlayMotion(open: boolean, kind: 'surface' | 'hint' = 'surface') {
  const reduced = useReducedMotion();
  const progress = React.useRef(new Animated.Value(open ? 1 : 0)).current;
  const [mounted, setMounted] = React.useState(open);
  React.useEffect(() => {
    const {enter, exit} = overlayDurations(reduced, kind);
    if (open) {
      setMounted(true);
      if (enter === 0) progress.setValue(1);
      else Animated.timing(progress, {toValue: 1, duration: enter, useNativeDriver: native}).start();
      return undefined;
    }
    if (exit === 0) {
      progress.setValue(0);
      setMounted(false);
      return undefined;
    }
    Animated.timing(progress, {toValue: 0, duration: exit, useNativeDriver: native}).start(({finished}: {finished: boolean}) => {
      if (finished) setMounted(false);
    });
    return () => progress.stopAnimation();
  }, [open, reduced, kind, progress]);
  const rise = (px: number) => ({
    opacity: progress,
    transform: [{translateY: progress.interpolate({inputRange: [0, 1], outputRange: [px, 0]})}],
  });
  /** Opacity plus a horizontal slide from `px` away (negative: from the left). */
  const slideX = (px: number) => ({
    opacity: progress,
    transform: [{translateX: progress.interpolate({inputRange: [0, 1], outputRange: [px, 0]})}],
  });
  return {mounted: mounted || open, progress, fade: {opacity: progress}, rise, slideX};
}
