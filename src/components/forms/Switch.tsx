import React from 'react';
import {Pressable, View, Animated, StyleSheet, I18nManager, useReducedMotion} from '../../rn';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {TouchTarget, useMinTarget, useSlop} from '../TouchTarget';
import {scaleCap} from '../targetSlop';
import {useTheme} from '../../theme/ThemeContext';
import {motion} from '../../theme/tokens.js';
import {toRNSpring} from '../../theme/spring.js';
import {Icon} from '../core/Icon';
import {spaceKeyHandler} from './space-key.js';
import {driveProgress, PRESSED_SIZE, THUMB} from './switch-motion.js';

/**
 * M3 switch — a 52×32 track with a thumb that grows from 16dp (off) to 24dp (on), and to 28dp while
 * pressed. That size change is the M3 Expressive detail most ports drop, and it is the whole reason
 * the switch reads as physical.
 *
 * One progress value (0 = off, 1 = on) drives the thumb position, size and the track and thumb colours,
 * so they move together. It runs on the STANDARD fast spatial spring (damping ratio 0.9, about 0.15%
 * overshoot, settles in about 220 ms): a switch travels once from one end to the other and stops, it
 * never bounces. The expressive spring (ratio 0.6) is for hero moments, not for a toggle. Pressing
 * grows the thumb to 28dp. Under reduced motion the move is instant. A second tap re-targets the
 * running spring, so it stays on one monotonic path to the latest value. `Animated.spring` reads
 * `damping` as a coefficient, so the token goes through `toRNSpring` first.
 */
export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  /** Mirror the thumb (on is the left end). Defaults to `I18nManager.isRTL`. */
  rtl?: boolean;
  style?: object;
}

const styles = StyleSheet.create({
  track: {width: 52, height: 32, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 2},
  haloAnchor: {position: 'absolute', top: '50%', width: 0, height: 0, alignItems: 'center', justifyContent: 'center'},
  halo: {width: 40, height: 40},
  /* A fixed 28dp box; position and size come from transforms, so no layout property animates (#212 family). */
  thumb: {position: 'absolute', top: 0, width: THUMB.box, height: THUMB.box, borderRadius: THUMB.box / 2, alignItems: 'center', justifyContent: 'center'},
  /* Inset by -2 to cover the track's 2dp border box: absolute children are placed inside the border. */
  disabledTrack: {position: 'absolute', top: -2, start: -2, end: -2, bottom: -2, borderRadius: 16, borderWidth: 2},
  iconScale: {width: THUMB.box, height: THUMB.box, alignItems: 'center', justifyContent: 'center'},
});

const SPRING = toRNSpring(motion.spring.standardFastSpatial);
const clamp = {extrapolate: 'clamp'} as const;

export function Switch({value = false, disabled = false, icons = false, onValueChange, accessibilityLabel, rtl = I18nManager.isRTL, style}: SwitchProps) {
  const {colors, state} = useTheme();
  /* 52x32 track: 8dp above and below reach 48dp. Width is already past it. */
  /* The cap grows with the text size, or it would hold the target at 48dp at 200% text. */
  const slop = useSlop(52, 32, {y: scaleCap(8, 32, useMinTarget())});
  const reduced = useReducedMotion();
  const anim = React.useRef(new Animated.Value(value ? 1 : 0)).current;
  const press = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    // Re-targets from the current value and velocity when a tap lands mid-flight.
    driveProgress(Animated, anim, value ? 1 : 0, reduced, SPRING);
  }, [value, reduced]);

  const setPressed = (on: boolean) => {
    driveProgress(Animated, press, on ? 1 : 0, reduced, SPRING);
  };

  // The thumb grows around its centre, which runs from 14 (off) to 32 (on) inside the track's padding box.
  // Pressed it is 28 from either end (see `thumbSizeAt`): rest size fades out as the pressed size fades in.
  const rest = anim.interpolate({inputRange: [0, 1], outputRange: [16, 24], ...clamp});
  const size = Animated.add(
    Animated.multiply(rest, press.interpolate({inputRange: [0, 1], outputRange: [1, 0], ...clamp})),
    press.interpolate({inputRange: [0, 1], outputRange: [0, PRESSED_SIZE], ...clamp}),
  );
  const centre = anim.interpolate({inputRange: [0, 1], outputRange: [THUMB.offCentre, THUMB.offCentre + THUMB.travel]});
  // Thumb travel from its off position (0) to its on position (18dp), and its size as a scale over the 28dp box.
  const travel = anim.interpolate({inputRange: [0, 1], outputRange: [0, THUMB.travel]});
  const thumbScale = Animated.divide(size, PRESSED_SIZE);
  // The check icon is drawn at its own size, so it counter-scales the thumb.
  const iconScale = Animated.divide(PRESSED_SIZE, size);
  const trackColor = anim.interpolate({inputRange: [0, 1], outputRange: [colors.surfaceContainerHighest, colors.primary], ...clamp});
  const borderColor = anim.interpolate({inputRange: [0, 1], outputRange: [colors.outline, colors.primary], ...clamp});
  const thumbColor = anim.interpolate({inputRange: [0, 1], outputRange: [colors.outline, colors.onPrimary], ...clamp});
  /* Disabled is the M3 tone, not a faded node (#210). The track (surfaceContainerHighest off, on-surface on,
     with an on-surface outline when off; on, the fill is already on-surface, so no outline) is drawn at 12% on a
     sibling layer under the thumb; RN has no colour-mix(), and
     fading the track itself would fade the thumb inside it too. The thumb is on-surface at 38% off and opaque
     surface on; the check icon is on-surface at 38%. Nothing fades the root, so the focus ring stays full. */
  const off = disabled ? {track: 'transparent', border: 'transparent', thumb: value ? colors.surface : colors.onSurface} : null;

  return (
    <Pressable
      onPress={() => onValueChange?.(!value)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={disabled}
      accessibilityRole="switch"
      /* react-native-web 0.21 reads `role` and `aria-*`, not `accessibilityRole`/`accessibilityState`,
         so without these the DOM node has no role or aria-checked. Native reads the props around them. */
      role="switch"
      aria-checked={value}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: value, disabled}}
      hitSlop={slop}
      {...({onKeyDown: spaceKeyHandler(() => !disabled && onValueChange?.(!value))} as object)}
      style={style}>
      {({pressed, hovered, focused}: PressState) => (<>
      {disabled ? null : <TouchTarget slop={slop} />}
      <Animated.View style={[styles.track, {backgroundColor: off ? off.track : trackColor, borderWidth: 2, borderColor: off ? off.border : borderColor}]}>
        {off ? (
          <View pointerEvents="none" style={[styles.disabledTrack, {backgroundColor: value ? colors.onSurface : colors.surfaceContainerHighest, borderColor: value ? 'transparent' : colors.onSurface, opacity: state.disabledContainer}]} />
        ) : null}
        {/* 40dp halo, a sibling painted BEFORE the thumb: M3 puts the handle above the state layer, so the
            thumb fill is never tinted. A zero-size box at the thumb's centre (it follows the on/off spring, not the
            pressed size), whose centred child overflows equally. */}
        {disabled ? null : (
          <Animated.View pointerEvents="none" style={[styles.haloAnchor, rtl ? {right: 0, transform: [{translateX: Animated.multiply(centre, -1)}]} : {left: 0, transform: [{translateX: centre}]}]}>
            <View style={styles.halo}>
              <StateLayer color={value ? colors.primary : colors.onSurface} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            </View>
          </Animated.View>
        )}
        <Animated.View testID="switch-thumb" style={[styles.thumb, {backgroundColor: off ? off.thumb : thumbColor, opacity: off && !value ? state.disabledContent : 1, ...(rtl ? {right: 0} : {left: 0}), transform: [{translateX: rtl ? Animated.multiply(travel, -1) : travel}, {scale: thumbScale}]}]}>
          {icons && value ? (
            <Animated.View style={[styles.iconScale, {transform: [{scale: iconScale}]}, off ? {opacity: state.disabledContent} : null]}>
              <Icon name="check" size={16} color={off ? colors.onSurface : colors.onPrimaryContainer} />
            </Animated.View>
          ) : null}
        </Animated.View>
      </Animated.View>
      </>)}
    </Pressable>
  );
}
