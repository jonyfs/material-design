import React from 'react';
import {Animated, Easing, Platform, useReducedMotion} from '../rn';
import {easing} from '../theme/easing.js';
import {useTheme} from '../theme/ThemeContext';
import {overlayDurations, overlayTravel} from './overlayDurations.js';

/* react-native-web has no native driver: it warns and falls back to JS. Device builds animate opacity and transform natively. */
const native = Platform.OS !== 'web';
const ENTER = easing('standardDecelerate', Easing);
const EXIT = easing('standardAccelerate', Easing);

/**
 * Presence for an overlay that is mounted only while open. `mounted` stays true through the exit so the
 * surface can leave instead of vanishing; `progress` runs 0 to 1 (enter, decelerating) and back (exit,
 * accelerating) on the theme's motion durations. An overlay that is already open at first render does not
 * animate in.
 *
 * `fade`, `rise(px)` and `slideX(px)` are ready-made styles: opacity, and opacity plus a vertical or horizontal
 * slide from `px` away. Reduced motion keeps the fade and its timing and drops the slide, so `mounted` always
 * outlives `open` by the exit.
 */
export function useOverlayMotion(open: boolean, kind: 'surface' | 'hint' = 'surface') {
  const reduced = useReducedMotion();
  const {motion} = useTheme();
  const {enter, exit} = overlayDurations(motion, kind);
  const progress = React.useRef(new Animated.Value(open ? 1 : 0)).current;
  const [mounted, setMounted] = React.useState(open);
  React.useEffect(() => {
    const target = open ? 1 : 0;
    let current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- presence belongs to the animation this effect starts and ends; `mounted || open` already covers the first render
    if (open) setMounted(true);
    Animated.timing(progress, {toValue: target, duration: open ? enter : exit, easing: open ? ENTER : EXIT, useNativeDriver: native}).start(({finished}: {finished: boolean}) => {
      /* The next run of this effect takes over from here. */
      if (!current) return;
      /* Cut short by nothing of ours: the caller unmounted the animated view, which stops the value for good. Without
         this a surface that came back later would stay where it was, half faded, and a closed one would never leave. */
      if (!finished) progress.setValue(target);
      if (!open) setMounted(false);
    });
    return () => {
      current = false;
      progress.stopAnimation();
    };
  }, [open, enter, exit, progress]);
  const from = (px: number) => progress.interpolate({inputRange: [0, 1], outputRange: [overlayTravel(px, reduced), 0]});
  const rise = (px: number) => ({opacity: progress, transform: [{translateY: from(px)}]});
  /** Opacity plus a horizontal slide from `px` away (negative: from the left). */
  const slideX = (px: number) => ({opacity: progress, transform: [{translateX: from(px)}]});
  return {mounted: mounted || open, progress, fade: {opacity: progress}, rise, slideX};
}
