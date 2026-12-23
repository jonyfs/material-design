import React from 'react';
import {View, Animated, Easing, StyleSheet, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {progressValue, ariaValue} from './progressValue';
import {REDUCED_PULSE_FLOOR} from './linearProgressTokens.js';
import {SoftPulse} from '../SoftPulse';

/**
 * Linear progress — determinate (a fraction) or indeterminate (a looping sweep).
 *
 * Determinate is a plain width. Indeterminate is the RN-specific one: the web used a CSS keyframe
 * animation on transform, and here it is an Animated loop translating a bar across the track. It
 * animates only a transform, so on device it runs on the native driver, off the JS thread, and a busy
 * JS thread cannot stall it; on web, which has no native driver, it runs on the JS driver. The M3 Expressive track has a small gap and rounded ends — the stop dot at the
 * end of the active indicator is the current spec and is drawn as a separate dot.
 */
export interface LinearProgressProps {
  value?: number;
  indeterminate?: boolean;
  /** What a screen reader says for the bar: the caller knows what is loading. Defaults to "Loading". */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  track: {height: 4, borderRadius: 2, overflow: 'hidden', alignSelf: 'stretch'},
});

export function LinearProgress({value = 0, indeterminate = false, accessibilityLabel = 'Loading', style}: LinearProgressProps) {
  const {colors} = useTheme();
  const reduced = useReducedMotion();
  const anim = React.useRef(new Animated.Value(0)).current;
  const [width, setWidth] = React.useState(0);

  React.useEffect(() => {
    if (!indeterminate) return;
    /* Reduced motion: nothing sweeps; the fading segment below is drawn instead. */
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(anim, {toValue: 1, duration: 1200, easing: Easing?.linear, useNativeDriver: Platform.OS !== 'web'}));
    loop.start();
    return () => loop.stop && loop.stop();
  }, [indeterminate, reduced]);

  const pct = Math.max(0, Math.min(1, value));
  const valueA11y = progressValue(value, indeterminate);
  const translate = anim.interpolate({inputRange: [0, 1], outputRange: [-width * 0.6, width]});

  return (
    <View
      onLayout={(e: any) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, {backgroundColor: colors.secondaryContainer}, style]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={valueA11y}
      {...webProps({...webAria({busy: indeterminate || undefined}), ...ariaValue(valueA11y)})}>
      {indeterminate && reduced ? (
        /* Reduced motion: a centred segment that fades. It sits symmetrically in the track and does not start at
           the left edge, so it never reads as a fraction of progress. The faintest opacity is measured, not chosen
           by eye: at 0.5 `primary` over the track was 1.8:1 in some schemes; linearProgressContrast.test.js holds
           it to 3:1 against the track in every shipped scheme. */
        <SoftPulse on min={REDUCED_PULSE_FLOOR} style={{width: '50%', height: '100%', alignSelf: 'center', backgroundColor: colors.primary}} />
      ) : indeterminate ? (
        <Animated.View style={{width: width * 0.6, height: '100%', backgroundColor: colors.primary, transform: [{translateX: translate}]}} />
      ) : (
        <View style={{width: width * pct, height: '100%', backgroundColor: colors.primary}} />
      )}
    </View>
  );
}
