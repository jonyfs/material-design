import React from 'react';
import {View, StyleSheet, PanResponder} from '../../rn';
import type {GestureResponderEvent, PanResponderGestureState, LayoutChangeEvent} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {StateLayer} from '../StateLayer';
import {valueFromY, fractionOf, keyToValue} from './sliderVertical.js';
import {nudgeValue, sliderActions, valueLabelText} from './sliderValue.js';
import {HANDLE_WIDTH, HANDLE_WIDTH_ACTIVE, SliderValueLabel, useSliderStates} from './SliderHandle';

/**
 * Vertical slider (M3 Expressive): the continuous slider turned on its side, for volume, brightness and
 * other levels that read as "more is up". The bottom is the minimum.
 *
 * It is controlled: `value` comes from the caller and `onValueChange` reports drags and keys, so a story
 * control and the control itself can never disagree.
 *
 * The control is 48dp wide, the real touch target, not a 16dp track with `hitSlop` (which does nothing on
 * the web). Drag is `PanResponder`, as in Slider. The keyboard follows the WAI-ARIA slider pattern with
 * `aria-orientation="vertical"`: Up and Right increase, Down and Left decrease, Page keys take ten steps,
 * Home and End jump. Arrow keys are NOT mirrored in right-to-left, because a vertical axis has no
 * reading direction. The screen-reader swipe up and down moves one step, like the arrows.
 *
 * While pressed or keyboard-focused the handle thins to 2dp and a label on its trailing side shows the value; keyboard
 * focus also draws the theme's focus ring around the handle.
 */
export interface VerticalSliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Track length in dp. */
  height?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  /** Required name: a slider with no name is announced as just "slider". */
  accessibilityLabel: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused, e.g. `(s) => formatTime(s)`. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {width: 48, alignItems: 'center', justifyContent: 'flex-end'},
  track: {position: 'absolute', width: 16, top: 0, bottom: 0, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end'},
  handle: {position: 'absolute', width: 44, borderRadius: 2, alignSelf: 'center'},
});

export function VerticalSlider({
  value = 0, min = 0, max = 100, step, height = 200, disabled = false,
  onValueChange, onSlidingComplete, accessibilityLabel, valueText, formatValue, style,
}: VerticalSliderProps) {
  const {colors, state} = useTheme();
  const [h, setH] = React.useState(height);
  const f = fractionOf(value, min, max);
  const {pressed, focused, active, pressStart, pressEnd, keyUsed, onFocus, onBlur} = useSliderStates();
  const thickness = active && !disabled ? HANDLE_WIDTH_ACTIVE : HANDLE_WIDTH;

  /* PanResponder is created once, so everything it reads lives in a ref. */
  const live = React.useRef({h, min, max, step, disabled, value, onValueChange, onSlidingComplete});
  live.current = {h, min, max, step, disabled, value, onValueChange, onSlidingComplete};

  const pan = React.useMemo(() => {
    let startY = 0;
    let startPage = 0;
    let last = 0;
    const seek = (y: number) => {
      const s = live.current;
      if (s.disabled) return;
      last = valueFromY(y, s.h, s.min, s.max, s.step);
      s.onValueChange?.(last);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled,
      onMoveShouldSetPanResponder: () => !live.current.disabled,
      onPanResponderGrant: (e: GestureResponderEvent, g: PanResponderGestureState) => {
        pressStart();
        startY = e.nativeEvent.locationY;
        startPage = g.y0;
        last = live.current.value;
        seek(startY);
      },
      onPanResponderMove: (_e: GestureResponderEvent, g: PanResponderGestureState) => seek(startY + (g.moveY - startPage)),
      onPanResponderRelease: () => { pressEnd(); live.current.onSlidingComplete?.(last); },
      onPanResponderTerminate: () => { pressEnd(); live.current.onSlidingComplete?.(last); },
    });
  }, []);

  const commit = (next: number) => {
    if (next === live.current.value) return;
    live.current.onValueChange?.(next);
    live.current.onSlidingComplete?.(next);
  };
  const nudge = (delta: number) => {
    const s = live.current;
    if (!s.disabled) commit(nudgeValue(s.value, delta, s.min, s.max, s.step));
  };

  const onKeyDown = (e: {key: string; preventDefault?: () => void}) => {
    keyUsed();
    const next = keyToValue(e.key, live.current.value, live.current.min, live.current.max, live.current.step);
    if (next === null) return;
    e.preventDefault?.();
    commit(next);
  };

  return (
    <View
      {...pan.panHandlers}
      onLayout={(e: LayoutChangeEvent) => setH(e.nativeEvent.layout.height)}
      {...webProps({
        role: 'slider',
        tabIndex: disabled ? undefined : 0,
        onKeyDown: disabled ? undefined : onKeyDown,
        'aria-orientation': 'vertical',
        'aria-label': accessibilityLabel,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': value,
        'aria-valuetext': valueText,
        'aria-disabled': disabled || undefined,
      })}
      {...sliderActions(disabled, nudge)}
      onFocus={onFocus}
      onBlur={onBlur}
      focusable={!disabled}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{min, max, now: value, text: valueText}}
      /* Raised while the label shows, or whatever sits beside the slider would paint over it. */
      style={[styles.root, {height}, active && !disabled ? {zIndex: 1} : null, style]}>
      {/* Disabled is the M3 tone, not a faded root (#210): active track and handle on-surface at 38%, the inactive
          track on-surface at 12% on its own layer above the active part, so the tones never stack. */}
      <View style={[styles.track, {backgroundColor: disabled ? 'transparent' : colors.secondaryContainer}]} pointerEvents="none">
        {disabled ? <View style={{position: 'absolute', top: 0, start: 0, end: 0, height: `${(1 - f) * 100}%`, backgroundColor: colors.onSurface, opacity: state.disabledContainer}} /> : null}
        <View style={{height: `${f * 100}%`, backgroundColor: disabled ? colors.onSurface : colors.primary, opacity: disabled ? state.disabledContent : 1}} />
      </View>
      {disabled ? null : (
        <SliderValueLabel vertical show={active} center={h * f} trackLength={h}
          text={valueLabelText({value, min, max, step, valueText, formatValue})} />
      )}
      <View
        pointerEvents="none"
        style={[styles.handle, {height: thickness, backgroundColor: disabled ? colors.onSurface : colors.primary, opacity: disabled ? state.disabledContent : 1, bottom: Math.max(0, Math.min(h - thickness, h * f - thickness / 2))}]}>
        {disabled ? null : <StateLayer color={colors.primary} radius={2} pressed={pressed} focused={focused} />}
      </View>
    </View>
  );
}
