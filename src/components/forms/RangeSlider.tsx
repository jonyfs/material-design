import React from 'react';
import {View, Text, PanResponder, I18nManager, StyleSheet, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {TouchTarget, useSlop} from '../TouchTarget';
import {isRtlElement} from '../../rtl';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {StateLayer} from '../StateLayer';
import {thumbBounds, trackHitSlop} from './rangeSliderBounds';
import {SliderValueLabel, useSliderStates} from './SliderHandle';
import {nudgeValue, sliderActions, TRACK_GAP} from './sliderValue.js';

/**
 * Two thumbs on one track — a price range, an age range, opening hours.
 *
 * The thumbs cannot cross. Dragging the low thumb past the high one stops it at the high one (minus
 * `minGap`), rather than swapping which thumb is which: a swap mid-drag hands the user's finger to the
 * other end of the range and is impossible to recover from by feel.
 *
 * Each thumb is its own `slider` with its own label ("Minimum price", "Maximum price") and arrow-key
 * steps, so assistive tech drives them independently: the screen-reader swipe up and down takes the same path as the
 * arrows. The readout above the track uses `format`, so a currency range shows money, not bare numbers.
 *
 * As Slider's handle does, a thumb shows its value in a label while it is pressed or keyboard-focused, and a press also
 * tints it. One label shows at a time: the pressed thumb's wins over a focused one's.
 */
export interface RangeSliderProps {
  value: [number, number];
  onChange?: (v: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  minGap?: number;
  format?: (n: number) => string;
  labels?: [string, string];
  disabled?: boolean;
  style?: object;
}

const THUMBS = [0, 1] as const;
const THUMB_REACH = 10;
/* The 20dp thumb is centred in the 44dp track: its top is this far above the track's bottom. */
const THUMB_TOP = 32;
type KeyEvt = {currentTarget?: unknown; key?: string; nativeEvent?: {key?: string}; preventDefault?: () => void};

export function RangeSlider({value, onChange, min = 0, max = 100, step = 1, minGap = 0, format = String, labels = ['Minimum', 'Maximum'], disabled = false, style}: RangeSliderProps) {
  const {colors, typescale, state} = useTheme();
  /* The 20dp thumbs are dragged through this 44dp track (its pan handlers pick the nearer thumb), so the track is the
     target and has to reach 48dp: 2dp above and below on the web, 4dp above on device (`trackHitSlop`). */
  const slop = useSlop(48, 44, {y: 2});
  const [w, setW] = React.useState(0);
  /* The pan responder is created once, so it must never close over props or state: everything it needs
     (value, width, onChange, and min/max/step/minGap) is read from this ref, rewritten on every render.
     `handlers` is rewritten the same way and the responder only forwards to it. */
  const ref = React.useRef({value, w, onChange, min, max, step, minGap});
  ref.current = {value, w, onChange, min, max, step, minGap};
  const set = (i: 0 | 1, n: number) => {
    if (disabled) return;
    const {value: [lo, hi], min, max, step, minGap, onChange} = ref.current;
    const v = Math.round((Math.min(max, Math.max(min, n)) - min) / step) * step + min;
    onChange?.(i === 0 ? [Math.min(v, hi - minGap), hi] : [lo, Math.max(v, lo + minGap)]);
  };
  /* Direction of the gesture in progress, read from the pressed element at the start of the press (see Slider). */
  const gestureRtl = React.useRef(I18nManager.isRTL);
  const toVal = (px: number) => {
    const {w, min, max} = ref.current;
    return min + (Math.max(0, Math.min(w, gestureRtl.current ? w - px : px)) / (w || 1)) * (max - min);
  };
  /* One responder on the track. A press moves whichever thumb is NEARER, so grabbing anywhere on the
     track works and the thumbs never need their own hit areas — two overlapping responders fought over
     the gesture when the thumbs sat close together. */
  const grab = React.useRef<0 | 1>(0);
  const lowState = useSliderStates();
  const highState = useSliderStates();
  const thumbs = [lowState, highState] as const;
  const handlers = React.useRef<any>({});
  handlers.current = {
    grant: (e: any) => {
      gestureRtl.current = isRtlElement(e.nativeEvent?.target ?? e.currentTarget, I18nManager.isRTL);
      const v = toVal(e.nativeEvent.locationX ?? 0), [lo, hi] = ref.current.value;
      grab.current = Math.abs(v - lo) <= Math.abs(v - hi) ? 0 : 1;
      if (!disabled) thumbs[grab.current].pressStart();
      set(grab.current, v);
    },
    end: () => thumbs[grab.current].pressEnd(),
    move: (e: any) => set(grab.current, toVal(e.nativeEvent.locationX ?? 0)),
  };
  const pan = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => handlers.current.grant(e),
    onPanResponderMove: (e) => handlers.current.move(e),
    onPanResponderRelease: () => handlers.current.end(),
    onPanResponderTerminate: () => handlers.current.end(),
  }), []);
  const bounds = (i: 0 | 1) => thumbBounds(i === 0 ? 0 : 1, value, min, max, minGap);
  /** One step of thumb `i`, shared by the arrow keys and the screen-reader actions. Stops at the other thumb. */
  const nudge = (i: 0 | 1, direction: number) => {
    const {value: v, min, max, step, minGap} = ref.current;
    const b = thumbBounds(i, v, min, max, minGap);
    const next = nudgeValue(v[i], direction, b.min, b.max, step);
    if (next !== v[i]) set(i, next);
  };
  /* The thumb whose label shows: the pressed one, else the keyboard-focused one. */
  const labelled = THUMBS.find((i) => thumbs[i].pressed) ?? THUMBS.find((i) => thumbs[i].focused);
  /* Kept after the release or blur, so the label fades out where it was. */
  const lastLabelled = React.useRef<0 | 1>(0);
  if (labelled !== undefined) lastLabelled.current = labelled;
  const at = lastLabelled.current;
  const pct = (n: number) => ((n - min) / (max - min)) * 100;
  const inactiveRail = disabled ? {backgroundColor: colors.onSurface, opacity: state.disabledContainer} : {backgroundColor: colors.surfaceContainerHighest};
  const keys = (i: 0 | 1) => (e: KeyEvt) => {
    const k = e.key || e.nativeEvent?.key, rtl = isRtlElement(e.currentTarget, I18nManager.isRTL);
    thumbs[i].keyUsed();
    const d = k === 'ArrowUp' || k === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : k === 'ArrowDown' || k === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
    if (d) { e.preventDefault?.(); nudge(i, d); }
  };
  return (
    <View style={style}>
      <Text style={[typescale.titleSmall, {color: colors.onSurface, marginBottom: 12}]}>{format(value[0])} – {format(value[1])}</Text>
      {/* The end thumbs reach 10dp past the track, and they take no touch on device, so the track does there. */}
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} hitSlop={trackHitSlop(THUMB_REACH, slop)} style={styles.track} {...pan.panHandlers}>
        <TouchTarget slop={slop} />
        {/* The rail stops short of each thumb (the M3 handle gap), so a thumb's focus ring lies on the page and not across
            the rail. Thumbs close together leave a piece with no width.
            Disabled is the M3 tone, not a faded track (#210): the active rail and thumbs are on-surface at 38%, the
            inactive rail on-surface at 12%. The pieces take no touch: a device reads `locationX` from the view touched. */}
        <View testID="slider-track" pointerEvents="none" style={[styles.rail, styles.beforeThumb, inactiveRail, {end: 100 - pct(value[0]) + '%'}]} />
        <View testID="slider-track" pointerEvents="none" style={[styles.rail, styles.beforeThumb, styles.afterThumb, {backgroundColor: disabled ? colors.onSurface : colors.primary, opacity: disabled ? state.disabledContent : 1, start: pct(value[0]) + '%', end: 100 - pct(value[1]) + '%'}]} />
        <View testID="slider-track" pointerEvents="none" style={[styles.rail, styles.afterThumb, inactiveRail, {start: pct(value[1]) + '%'}]} />
        {THUMBS.map((i) => (
          <View
            key={i}
            /* A device reads `locationX` from the view touched, so neither a thumb nor its ring may be it. `box-none`
               keeps the thumb an accessibility element. The web measures from the track, and a click focuses the thumb. */
            pointerEvents={Platform.OS === 'web' ? undefined : 'box-none'}
            focusable={!disabled}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={keys(i)}
            onFocus={thumbs[i].onFocus}
            onBlur={thumbs[i].onBlur}
            {...sliderActions(disabled, (d) => nudge(i, d))}
            accessibilityRole="adjustable"
            accessibilityLabel={labels[i]}
            accessibilityValue={{min: bounds(i).min, max: bounds(i).max, now: value[i], text: format(value[i])}}
            accessibilityState={{disabled}}
            /* react-native-web drops accessibilityValue and accessibilityState, so the web gets slider semantics from aria-*. */
            {...webProps({role: 'slider', 'aria-valuemin': bounds(i).min, 'aria-valuemax': bounds(i).max, 'aria-valuenow': value[i], 'aria-valuetext': format(value[i]), ...webAria({disabled: disabled || undefined})})}
            style={[styles.thumb, {start: pct(value[i]) + '%', backgroundColor: disabled ? colors.onSurface : colors.primary, borderColor: colors.surface}, disabled ? {opacity: state.disabledContent} : null]}>
            {/* StateLayer shows the ring after keyboard input only, so a mouse press on a thumb draws none. The layer is
                on-primary, or it would not show on the primary thumb. */}
            {disabled ? null : <StateLayer color={colors.onPrimary} radius={10} pressed={thumbs[i].pressed} focused={thumbs[i].focused} ringOutward={2} />}
          </View>
        ))}
        {disabled ? null : (
          <SliderValueLabel show={labelled !== undefined} center={(w * pct(value[at])) / 100} trackLength={w} handleTop={THUMB_TOP} text={format(value[at])} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {height: 44, justifyContent: 'center'},
  rail: {position: 'absolute', start: 0, end: 0, height: 4, borderRadius: 2},
  /* From a thumb's centre: its 10dp radius and the gap. */
  beforeThumb: {marginEnd: 10 + TRACK_GAP},
  afterThumb: {marginStart: 10 + TRACK_GAP},
  thumb: {position: 'absolute', width: 20, height: 20, marginStart: -10, borderRadius: 10, borderWidth: 2},
});
