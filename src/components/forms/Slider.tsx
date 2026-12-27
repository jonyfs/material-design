import React from 'react';
import {View, StyleSheet, PanResponder, I18nManager} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {TouchTarget, useSlop} from '../TouchTarget';
import {isRtlElement} from '../../rtl';
import {StateLayer} from '../StateLayer';
import {nudgeValue, sliderActions, trackGap, valueLabelText} from './sliderValue.js';
import {HANDLE_WIDTH, HANDLE_WIDTH_ACTIVE, SliderValueLabel, useSliderStates} from './SliderHandle';

/**
 * Continuous slider — active track, inactive track, and a handle you can drag.
 *
 * Drag is `PanResponder`, which is core React Native: no gesture dependency, no per-platform branch.
 * The earlier version was tap-to-seek only and claimed in its own comment that drag worked "under the
 * web shim" when nothing implemented it. A slider that answers a tap and ignores a drag is the most
 * obviously broken control a library can ship, so the seam grew responder support instead.
 *
 * Position comes from `locationX` captured once at grant, advanced by `gestureState.moveX`. Reading
 * `locationX` on every move would be simpler and is not reliable: platforms disagree about what a
 * move event's location is relative to once a responder has been granted. The delta from page
 * coordinates is exact on both.
 *
 * Keyboard: arrows step, Home/End jump, PageUp/PageDown take ten steps. `role="slider"` without
 * keyboard operation is a control only a mouse can use.
 *
 * The M3 Expressive handle is a tall thin bar (4×44), not the old circular knob. While pressed or keyboard-focused it
 * narrows to 2dp and a label above it shows the value; keyboard focus also draws the theme's focus ring around it.
 *
 * Screen readers: the swipe up and down (increment and decrement) takes the same one-step path as the arrow keys.
 */
export interface SliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  onSlidingStart?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  accessibilityLabel?: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent" or "3 of 5 stars". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused, e.g. `(s) => formatTime(s)`. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {height: 44, justifyContent: 'center', alignSelf: 'stretch'},
  track: {height: 16},
  /* M3: the outer ends are the track's 8dp, the ends that face the handle 2dp. */
  activeTrack: {position: 'absolute', top: 0, bottom: 0, start: 0, borderTopStartRadius: 8, borderBottomStartRadius: 8, borderTopEndRadius: 2, borderBottomEndRadius: 2},
  inactiveTrack: {position: 'absolute', top: 0, bottom: 0, end: 0, borderTopStartRadius: 2, borderBottomStartRadius: 2, borderTopEndRadius: 8, borderBottomEndRadius: 8},
  handle: {position: 'absolute', height: 44, borderRadius: 2},
});

export function Slider({
  value = 0, min = 0, max = 100, step, disabled = false,
  onValueChange, onSlidingStart, onSlidingComplete, accessibilityLabel, valueText, formatValue, style,
}: SliderProps) {
  const {colors, state} = useTheme();
  /* The root is 44dp: 2dp above and below reach 48dp. The press still lands on this View, so the pan handlers see it. */
  const slop = useSlop(48, 44, {y: 2});
  const [width, setWidth] = React.useState(0);
  const spoken = valueText;
  const {pressed, focused, active, pressStart, pressEnd, keyUsed, onFocus, onBlur} = useSliderStates();
  const handleWidth = active && !disabled ? HANDLE_WIDTH_ACTIVE : HANDLE_WIDTH;
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));

  const handleStart = Math.max(0, width * pct - handleWidth / 2);
  const gap = trackGap(handleStart, handleWidth, width);

  /* Every value the gesture needs, in a ref: PanResponder is created once, so anything it closes over
     directly would be the value from the first render. */
  const live = React.useRef({width, min, max, step, disabled, value, onValueChange, onSlidingStart, onSlidingComplete});
  live.current = {width, min, max, step, disabled, value, onValueChange, onSlidingStart, onSlidingComplete};

  /* Direction of the gesture in progress, read from the pressed element when the press starts so click, drag and
     keyboard agree (the keyboard reads the same element direction). */
  const gestureRtl = React.useRef(I18nManager.isRTL);

  const valueAt = (x: number) => {
    const s = live.current;
    /* Touch coordinates are PHYSICAL — locationX counts from the left edge whatever the reading
       direction — while the track fills from the LEADING edge. In RTL the leading edge is the right one,
       so the distance has to be measured from there, or dragging toward the fill shrinks it. */
    const lead = gestureRtl.current ? (s.width || 0) - x : x;
    let v = s.min + (lead / (s.width || 1)) * (s.max - s.min);
    if (s.step) v = Math.round(v / s.step) * s.step;
    return Math.max(s.min, Math.min(s.max, v));
  };

  const pan = React.useMemo(() => {
    let startX = 0;
    let startPage = 0;
    let last = 0;
    const seek = (x: number) => {
      const s = live.current;
      if (!s.width || s.disabled) return;
      last = valueAt(x);
      s.onValueChange?.(last);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled,
      onMoveShouldSetPanResponder: () => !live.current.disabled,
      onPanResponderGrant: (e: any, g: any) => {
        gestureRtl.current = isRtlElement(e.nativeEvent?.target ?? e.currentTarget, I18nManager.isRTL);
        pressStart();
        startX = e.nativeEvent.locationX;
        startPage = g.x0;
        last = live.current.value;
        live.current.onSlidingStart?.(last);
        seek(startX);
      },
      onPanResponderMove: (_e: any, g: any) => seek(startX + (g.moveX - startPage)),
      onPanResponderRelease: () => { pressEnd(); live.current.onSlidingComplete?.(last); },
      onPanResponderTerminate: () => { pressEnd(); live.current.onSlidingComplete?.(last); },
    });
  }, []);

  const nudge = (delta: number) => {
    const s = live.current;
    if (s.disabled) return;
    const next = nudgeValue(s.value, delta, s.min, s.max, s.step);
    if (next !== s.value) { s.onValueChange?.(next); s.onSlidingComplete?.(next); }
  };

  /* `onKeyDown`/`tabIndex` are web-only and ignored on device; `focusable` is the RN half of the same
     intent. Both are passed so neither runtime is the one without keyboard access. */
  const onKeyDown = (e: any) => {
    keyUsed();
    /* WAI-ARIA slider pattern: in RTL, Right decreases and Left increases, because "increase" means
       toward the end of the track and the end is on the left. Up/Down/Page keep their meaning. */
    const rtl = isRtlElement(e.currentTarget, I18nManager.isRTL);
    const map: Record<string, number> = {ArrowRight: rtl ? -1 : 1, ArrowUp: 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: -1, PageUp: 10, PageDown: -10};
    const dir = map[e.key];
    if (dir !== undefined) { e.preventDefault(); nudge(dir); return; }
    if (e.key === 'Home') { e.preventDefault(); live.current.onValueChange?.(live.current.min); }
    if (e.key === 'End') { e.preventDefault(); live.current.onValueChange?.(live.current.max); }
  };

  return (
    <View
      {...pan.panHandlers}
      onLayout={(e: any) => setWidth(e.nativeEvent.layout.width)}
      /* Spread through `object` because RN's `ViewProps` does not declare the web-only `onKeyDown`
         (see above); the prop and its value reach the View exactly as before. */
      {...({onKeyDown: disabled ? undefined : onKeyDown} as object)}
      {...sliderActions(disabled, nudge)}
      onFocus={onFocus}
      onBlur={onBlur}
      tabIndex={disabled ? undefined : 0}
      focusable={!disabled}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{min, max, now: value, text: spoken}}
      /* react-native-web 0.21 does not map accessibilityRole="adjustable" or accessibilityValue to the
         DOM, so the slider role and its value are stated in ARIA terms as well. */
      role="slider"
      aria-label={accessibilityLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={spoken}
      aria-disabled={disabled || undefined}
      style={[styles.root, style]}>
      {disabled ? null : <TouchTarget slop={slop} />}
      {/* Two segments with the M3 gap around the handle, so the focus ring lies on the page and not across the track.
          Disabled is the M3 tone, not a faded root (#210): active track and handle are on-surface at 38%, the
          inactive track on-surface at 12%. */}
      <View style={styles.track} pointerEvents="none">
        <View testID="slider-track" style={[styles.activeTrack, {width: gap.activeEnd, backgroundColor: disabled ? colors.onSurface : colors.primary, opacity: disabled ? state.disabledContent : 1}]} />
        <View testID="slider-track" style={[styles.inactiveTrack, {start: gap.inactiveStart, backgroundColor: disabled ? colors.onSurface : colors.secondaryContainer, opacity: disabled ? state.disabledContainer : 1}]} />
      </View>
      {disabled ? null : (
        <SliderValueLabel show={active} center={width * pct} trackLength={width}
          text={valueLabelText({value, min, max, step, valueText, formatValue})} />
      )}
      <View style={[styles.handle, {width: handleWidth, backgroundColor: disabled ? colors.onSurface : colors.primary, opacity: disabled ? state.disabledContent : 1, start: handleStart}]} pointerEvents="none">
        {disabled ? null : <StateLayer color={colors.primary} radius={2} pressed={pressed} focused={focused} ringOutward />}
      </View>
    </View>
  );
}
