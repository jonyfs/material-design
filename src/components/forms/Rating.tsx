import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet, I18nManager} from '../../rn';
import {isRtlElement} from '../../rtl';
import {TouchTarget, useSlop} from '../TouchTarget';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Give or show a score out of N — a review after a haircut, a product rating.
 *
 * One component, two jobs that must not be confused. `readOnly` is a DISPLAY: it renders halves, carries
 * `role="img"` with "4.5 out of 5", and is not focusable. Interactive is a radio group: whole steps only,
 * arrow keys move, and each star announces "3 of 5 stars". A display that looks pressable, or an input
 * that accepts 4.5 from a tap, are the two ways ratings usually go wrong.
 *
 * `count` beside a display ("4.8 · 212") is what makes the number trustworthy; a lone 5.0 from two
 * reviews and one from two thousand look identical without it.
 */
export interface RatingProps {
  value?: number;
  max?: number;
  onChange?: (v: number) => void;
  readOnly?: boolean;
  size?: number;
  count?: number;
  label?: string;
  style?: object;
}

type KeyEvt = {currentTarget?: unknown; key?: string; nativeEvent?: {key?: string}; preventDefault?: () => void};

export function Rating({value = 0, max = 5, onChange, readOnly = !onChange, size = 24, count, label = 'Rating', style}: RatingProps) {
  const {colors, typescale} = useTheme();
  /* Stars are 40dp wide and 2dp apart: 1dp a side horizontally (each takes half the gap), 4dp vertically, so a star
     answers over 42 x 48dp. Reaching 48 across would put a star's slop on its neighbour's surface. */
  const slop = useSlop(40, 40, {x: 1, y: 4});
  const refs = React.useRef<any[]>([]);
  /* Set by an arrow key; the focus moves only once the parent has confirmed the new value (#296). */
  const pendingFocus = React.useRef(false);
  /* A layout effect, so focus lands on the new tab stop in the same commit that makes it one. */
  React.useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const doc = typeof document === 'undefined' ? null : document;
    if (doc && !refs.current.includes(doc.activeElement)) return;
    refs.current[Math.max(0, Math.min(max, Math.round(value)) - 1)]?.focus?.();
  }, [value]);
  const star = (i: number) => (value >= i ? 'star' : value >= i - 0.5 ? 'star_half' : 'star');
  const filled = (i: number) => value >= i - 0.5;
  if (readOnly) {
    return (
      <View accessibilityRole="image" accessibilityLabel={value.toFixed(1).replace('.0', '') + ' out of ' + max + (count != null ? ', ' + count + ' reviews' : '')} style={[styles.row, style]}>
        {Array.from({length: max}, (_, k) => (
          <Icon key={k} name={star(k + 1)} filled={filled(k + 1)} size={size} color={filled(k + 1) ? colors.tertiary : colors.outline} />
        ))}
        {count != null ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, marginStart: 6}]}>{value.toFixed(1)} · {count}</Text> : null}
      </View>
    );
  }
  const key = (e: KeyEvt) => {
    const k = e.nativeEvent?.key || e.key;
    /* The row mirrors in RTL (the first star sits at the right), so Right/Left follow the VISUAL direction: toward the
       last star raises the value. Up/Down keep their meaning. */
    const rtl = isRtlElement(e.currentTarget, I18nManager.isRTL);
    const up = k === 'ArrowUp' || k === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const down = k === 'ArrowDown' || k === (rtl ? 'ArrowRight' : 'ArrowLeft');
    const next = up ? Math.min(max, Math.round(value) + 1) : down ? Math.max(1, Math.round(value) - 1) : 0;
    if (!next) return;
    e.preventDefault?.();
    /* Roving tabindex (#234): focus follows the value, so the group stays one tab stop and the arrows are found
       where the user is. It follows the value the parent sets, in the effect above: a parent that refuses the change
       keeps focus on the checked star, the only tab stop. */
    pendingFocus.current = true;
    onChange?.(next);
  };
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} onKeyDown={key} style={[styles.row, style]}>
      {Array.from({length: max}, (_, k) => {
        const n = k + 1, on = Math.round(value) >= n;
        const tabStop = k === Math.max(0, Math.min(max, Math.round(value)) - 1);
        return (
          <Pressable key={n} onPress={() => onChange?.(n)} accessibilityRole="radio"
            accessibilityState={{checked: Math.round(value) === n}} {...webProps(webAria({checked: Math.round(value) === n}))} accessibilityLabel={n + ' of ' + max + ' stars'}
            {...({ref: (el: unknown) => { refs.current[k] = el; }, tabIndex: tabStop ? 0 : -1} as object)}
            hitSlop={4} style={styles.hit}>
            {({pressed, hovered, focused}: PressState) => (<>
              <TouchTarget slop={slop} />
              <StateLayer color={colors.onSurface} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
              <Icon name="star" filled={on} size={size} color={on ? colors.tertiary : colors.outline} />
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 2},
  hit: {minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center'},
});
