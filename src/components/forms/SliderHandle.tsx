import React from 'react';
import {View, Text, Animated, StyleSheet} from '../../rn';
import type {LayoutChangeEvent} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {useOverlayMotion} from '../useOverlayMotion';
import {labelOffset} from './sliderValue.js';

/**
 * The pressed and focused states Slider and VerticalSlider share. Machinery, not a component to use on its own.
 *
 * M3 (androidx SliderTokens 41.1.19): the 4x44 handle narrows to 2dp while pressed or focused, and the value indicator
 * is inverse-surface with a label-large value, 12dp away from the handle.
 */
export const HANDLE_WIDTH = 4;
export const HANDLE_WIDTH_ACTIVE = 2;
const LABEL_GAP = 12;
const HANDLE_LENGTH = 44;

/**
 * `focused` is keyboard focus, as `:focus-visible`: a mouse click leaves focus on the slider, and neither the label nor
 * the ring may stay after the release. The first key after a click brings them back.
 */
export function useSliderStates() {
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  /* The press grants before the browser focuses the slider, so the focus it causes is a pointer focus whatever the browser says. */
  const pressing = React.useRef(false);
  return {
    pressed,
    focused,
    active: pressed || focused,
    pressStart: () => { pressing.current = true; setPressed(true); setFocused(false); },
    pressEnd: () => { pressing.current = false; setPressed(false); },
    keyUsed: () => setFocused(true),
    onFocus: (e: {currentTarget?: unknown}) => {
      const el = e.currentTarget as {matches?: (selector: string) => boolean} | null | undefined;
      setFocused(!pressing.current && (el?.matches ? el.matches(':focus-visible') : true));
    },
    onBlur: () => setFocused(false),
  };
}

type SliderValueLabelProps = {
  show: boolean;
  text: string;
  /** Centre of the handle, from the leading edge (horizontal) or the bottom (vertical). */
  center: number;
  trackLength: number;
  vertical?: boolean;
  /** Distance from the bottom of a horizontal control to the top of its handle, where that is not the 44dp bar. */
  handleTop?: number;
};

/**
 * The value label: above a horizontal handle, on the trailing side of a vertical one. It is hidden from assistive tech,
 * which already reads the slider's own value.
 */
export function SliderValueLabel({show, text, center, trackLength, vertical = false, handleTop = HANDLE_LENGTH}: SliderValueLabelProps) {
  const {colors, typescale, shape} = useTheme();
  const {mounted, fade} = useOverlayMotion(show, 'hint');
  const [length, setLength] = React.useState(0);
  if (!mounted) return null;
  const along = labelOffset(center, length, trackLength);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.anchor, vertical ? {bottom: along, start: '50%', marginStart: HANDLE_LENGTH / 2 + LABEL_GAP} : {start: along, bottom: handleTop + LABEL_GAP}, fade]}>
      <View
        {...webProps({'aria-hidden': true, dataSet: {sliderLabel: ''}})}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(e: LayoutChangeEvent) => setLength(vertical ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}
        /* Not drawn until it is measured: before that it would sit off centre for a frame. */
        style={[styles.label, {backgroundColor: colors.inverseSurface, borderRadius: shape.full, opacity: length ? 1 : 0}]}>
        <Text numberOfLines={1} style={[typescale.labelLarge, {color: colors.inverseOnSurface, fontVariant: ['tabular-nums']}]}>{text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {position: 'absolute'},
  label: {paddingHorizontal: 16, paddingVertical: 12},
});
