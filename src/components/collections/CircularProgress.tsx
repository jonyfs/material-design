import React from 'react';
import {View, Animated, Easing, StyleSheet, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {progressValue, ariaValue} from './progressValue';
import {SoftPulse} from '../SoftPulse';

/**
 * Circular progress. This is the component with NO honest pure-RN implementation of the determinate
 * arc: React Native cannot draw a partial ring without SVG (react-native-svg) or Skia. Rather than
 * ship a broken determinate mode, this renders:
 *
 *   · indeterminate — a rotating ring built from a bordered View, driven by an Animated rotate. This
 *     is a faithful spinner and needs no dependency.
 *   · determinate — falls back to the same spinner with a console note, UNLESS you pass a renderArc
 *     function (wire react-native-svg's Circle with strokeDashoffset there). The prop exists so the
 *     honest capability boundary is explicit rather than hidden.
 *
 * The library's stance: the spinner is dependency-free and correct; the determinate arc is one of the
 * handful of things that genuinely require a drawing library in React Native, and the readme lists it
 * among them.
 */
export interface CircularProgressProps {
  value?: number;
  indeterminate?: boolean;
  size?: number;
  strokeWidth?: number;
  /**
   * What a screen reader says: the caller knows what is loading. The spinner defaults to "Loading". With
   * `renderArc` the arc is a progressbar carrying `value` only when this is set; without it the arc stays
   * unannounced, so a wrapper that already carries the progressbar semantics is not announced twice.
   */
  accessibilityLabel?: string;
  renderArc?: (opts: {value: number; size: number; strokeWidth: number; color: string; track: string}) => React.ReactNode;
  style?: object;
}

let warnedDeterminate = false;

export function CircularProgress({
  value = 0, indeterminate = true, size = 48, strokeWidth = 4, renderArc, accessibilityLabel: labelProp, style,
}: CircularProgressProps) {
  /* An empty label is no label: '' would name nothing and still make the arc an unnamed progressbar (#338). */
  const accessibilityLabel = labelProp || undefined;
  const {colors} = useTheme();
  const reduced = useReducedMotion();
  const spin = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (!indeterminate) return;
    /* Reduced motion: the arc does not turn; the ring fades instead (`SoftPulse`). */
    if (reduced) { spin.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(spin, {toValue: 1, duration: 900, easing: Easing?.linear, useNativeDriver: Platform.OS !== 'web'}));
    loop.start();
    return () => loop.stop && loop.stop();
  }, [indeterminate, reduced]);

  /* A whole percent, as LinearProgress and LinearWavyProgress report it. */
  const valueA11y = progressValue(value, indeterminate);
  if (!indeterminate && renderArc) {
    const arc = renderArc({value, size, strokeWidth, color: colors.primary, track: colors.secondaryContainer});
    if (accessibilityLabel === undefined) return <View style={style}>{arc}</View>;
    return (
      <View style={style} accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} accessibilityValue={valueA11y}
        {...webProps(ariaValue(valueA11y))}>
        {arc}
      </View>
    );
  }
  if (!indeterminate && !renderArc && !warnedDeterminate) {
    warnedDeterminate = true;
    console.warn('[CircularProgress] Determinate mode needs a drawing library — RN cannot stroke a partial arc without react-native-svg or Skia. Pass renderArc to wire one, or use LinearProgress for determinate values. Falling back to the spinner.');
  }

  const rotate = spin.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']});
  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel ?? 'Loading'}
      accessibilityValue={valueA11y}
      {...webProps({...webAria({busy: indeterminate || undefined}), ...ariaValue(valueA11y)})}>
      <SoftPulse on={indeterminate && reduced}>
        <Animated.View
          style={{
            width: size, height: size, borderRadius: size / 2, borderWidth: strokeWidth,
            borderColor: colors.secondaryContainer, borderTopColor: colors.primary,
            transform: [{rotate}],
          }}
        />
      </SoftPulse>
    </View>
  );
}
