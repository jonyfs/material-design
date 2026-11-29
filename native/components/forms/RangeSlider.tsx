import React from 'react';
import {View, Text, PanResponder, I18nManager, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';

/**
 * Two thumbs on one track — a price range, an age range, opening hours.
 *
 * The thumbs cannot cross. Dragging the low thumb past the high one stops it at the high one (minus
 * `minGap`), rather than swapping which thumb is which: a swap mid-drag hands the user's finger to the
 * other end of the range and is impossible to recover from by feel.
 *
 * Each thumb is its own `slider` with its own label ("Minimum price", "Maximum price") and arrow-key
 * steps, so assistive tech drives them independently. The readout above the track uses `format`, so a
 * currency range shows money, not bare numbers.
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
  style?: object;
}

export function RangeSlider({value, onChange, min = 0, max = 100, step = 1, minGap = 0, format = String, labels = ['Minimum', 'Maximum'], style}: RangeSliderProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  /* onChange lives in the ref too: the pan responders are created once, and a closure over the first
     render's onChange would keep calling a stale handler after the parent re-renders. */
  const ref = React.useRef({value, w, onChange});
  ref.current = {value, w, onChange};
  const snap = (n) => Math.round((n - min) / step) * step + min;
  const set = (i, n) => {
    const [lo, hi] = ref.current.value;
    const v = snap(Math.min(max, Math.max(min, n)));
    ref.current.onChange?.(i === 0 ? [Math.min(v, hi - minGap), hi] : [lo, Math.max(v, lo + minGap)]);
  };
  const toVal = (px) => min + (Math.max(0, Math.min(ref.current.w, I18nManager.isRTL ? ref.current.w - px : px)) / (ref.current.w || 1)) * (max - min);
  /* One responder on the track. A press moves whichever thumb is NEARER, so grabbing anywhere on the
     track works and the thumbs never need their own hit areas — two overlapping responders fought over
     the gesture when the thumbs sat close together. */
  const grab = React.useRef(0);
  const pan = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const v = toVal(e.nativeEvent.locationX ?? 0), [lo, hi] = ref.current.value;
      grab.current = Math.abs(v - lo) <= Math.abs(v - hi) ? 0 : 1;
      set(grab.current, v);
    },
    onPanResponderMove: (e) => set(grab.current, toVal(e.nativeEvent.locationX ?? 0)),
  }), []);
  const pct = (n) => ((n - min) / (max - min)) * 100;
  const keys = (i) => (e) => {
    const k = e.key || e.nativeEvent?.key, rtl = I18nManager.isRTL;
    const d = k === 'ArrowUp' || k === (rtl ? 'ArrowLeft' : 'ArrowRight') ? step : k === 'ArrowDown' || k === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -step : 0;
    if (d) { e.preventDefault?.(); set(i, value[i] + d); }
  };
  return (
    <View style={style}>
      <Text style={[typescale.titleSmall, {color: colors.onSurface, marginBottom: 12}]}>{format(value[0])} – {format(value[1])}</Text>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={styles.track} {...pan.panHandlers}>
        <View style={[styles.rail, {backgroundColor: colors.surfaceContainerHighest}]} />
        <View style={[styles.rail, {backgroundColor: colors.primary, start: pct(value[0]) + '%', end: 100 - pct(value[1]) + '%'}]} />
        {[0, 1].map((i) => (
          <View
            key={i}
            focusable
            tabIndex={0}
            onKeyDown={keys(i)}
            accessibilityRole="adjustable"
            accessibilityLabel={labels[i]}
            accessibilityValue={{min, max, now: value[i], text: format(value[i])}}
            style={[styles.thumb, {start: pct(value[i]) + '%', backgroundColor: colors.primary, borderColor: colors.surface}]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {height: 44, justifyContent: 'center'},
  rail: {position: 'absolute', start: 0, end: 0, height: 4, borderRadius: 2},
  thumb: {position: 'absolute', width: 20, height: 20, marginStart: -10, borderRadius: 10, borderWidth: 2},
});
