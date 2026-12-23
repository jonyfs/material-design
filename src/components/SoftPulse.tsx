import React from 'react';
import {View, Animated, Easing, Platform, StyleSheet} from '../rn';
import {webStyle} from '../webStyle';

/**
 * The one reduced-motion form of an indeterminate indicator: it fades in place. An indicator that neither
 * moves nor fades reads as a stopped app, and a fade travels no distance.
 */
export const PULSE_MS = 800; // each way, as in Skeleton
export const PULSE_FADED = 0.5;

const web = Platform.OS === 'web';

interface SoftPulseProps {
  /** False draws the children still, with no animation. */
  on: boolean;
  /** The faintest opacity, for a shape that must keep its contrast while it fades. */
  min?: number;
  style?: object;
  children?: React.ReactNode;
}

export function SoftPulse({on, min = PULSE_FADED, style, children}: SoftPulseProps) {
  const phase = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (web || !on) return undefined;
    phase.setValue(0);
    const to = (toValue: number) => Animated.timing(phase, {toValue, duration: PULSE_MS, easing: Easing.inOut(Easing.ease), useNativeDriver: true});
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [on, phase]);
  const css = React.useMemo(() => web ? StyleSheet.create({
    pulse: webStyle({
      animationIterationCount: 'infinite', animationDuration: `${PULSE_MS}ms`, animationTimingFunction: 'ease-in-out',
      animationDirection: 'alternate', animationKeyframes: {'0%': {opacity: 1}, '100%': {opacity: min}},
    }),
  }) : null, [min]);
  if (css) return <View style={[style, on ? css.pulse : null]}>{children}</View>;
  /* A new view when the mode changes: one that ran on the native driver keeps its last native opacity. */
  return (
    <Animated.View key={on ? 'pulse' : 'still'} style={[style, on ? {opacity: phase.interpolate({inputRange: [0, 1], outputRange: [1, min]})} : null]}>
      {children}
    </Animated.View>
  );
}
