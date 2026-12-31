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
import {spaceKeyHandler} from './space-key.js';

/**
 * Give or show a score out of N — a review after a haircut, a product rating.
 *
 * One component, two jobs that must not be confused. `readOnly` is a DISPLAY: it renders halves, carries
 * `role="img"` with "4.5 out of 5" (after `label`, when given), and is not focusable. Interactive is a radio group: whole steps only,
 * arrow keys move, Enter and Space pick the focused star, and each star announces "3 of 5 stars". A display that looks pressable, or an input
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
  /** What is rated. Names the radio group ("Rating" by default) and comes before the score of a display. */
  label?: string;
  /** The built-in sentences; each defaults to English. */
  labels?: RatingLabels;
  /** BCP 47 tag for the score, spoken and visible, and for the visible count. Without it, or if it is not a valid tag,
   *  the decimal separator is a point and the count is not grouped. */
  locale?: string;
  style?: object;
}

export interface RatingLabels {
  /** A display's score; `value` is already formatted, with at most one decimal. */
  value?: (value: string, max: number, count?: number) => string;
  /** Each star of an interactive rating. */
  star?: (n: number, max: number) => string;
}

/** `locale` if it is a BCP 47 tag. `Intl` throws on anything else, such as `pt_BR` or a tag half typed. */
function tagOf(locale: string | undefined): string | undefined {
  try { return locale ? Intl.getCanonicalLocales(locale)[0] : undefined; } catch { return undefined; }
}

const formatters = new Map<string, Intl.NumberFormat>();
/** The score with `min` to one decimals. */
function formatScore(v: number, locale: string | undefined, min: 0 | 1): string {
  const key = `${locale ?? ''}|${min}`;
  let f = formatters.get(key);
  if (!f) { /* Without a locale: a point and no grouping, rounded the same way as with one (`toFixed` turns 4.35 into "4.3"). */
    f = new Intl.NumberFormat(locale || 'en-US', {minimumFractionDigits: min, maximumFractionDigits: 1, useGrouping: !!locale}); formatters.set(key, f); }
  return f.format(v);
}

const englishValue = (value: string, max: number, count?: number) => value + ' out of ' + max + (count != null ? ', ' + count + ' reviews' : '');
const englishStar = (n: number, max: number) => n + ' of ' + max + ' stars';

type KeyEvt = {currentTarget?: unknown; key?: string; nativeEvent?: {key?: string}; preventDefault?: () => void};

export function Rating({value = 0, max = 5, onChange, readOnly = !onChange, size = 24, count, label, labels, locale, style}: RatingProps) {
  const {colors, typescale} = useTheme();
  /* Stars are 40dp wide and 2dp apart: 1dp a side horizontally (each takes half the gap), 4dp vertically, so a star
     answers over 42 x 48dp. Reaching 48 across would put a star's slop on its neighbour's surface. */
  const slop = useSlop(40, 40, {x: 1, y: 4});
  const tag = tagOf(locale);
  const refs = React.useRef<any[]>([]);
  /* The score an arrow key or a press asked for; the focus moves only once the parent has answered (#296). An answer in the same
     update as the key is followed whatever the score, since a parent may adjust it. A later one is followed only if it is
     the score asked for, so a refusal does not pull the focus on some later change. */
  const pendingFocus = React.useRef<{score: number; sameUpdate: boolean} | null>(null);
  /* A layout effect, so focus lands on the new tab stop in the same commit that makes it one. */
  React.useLayoutEffect(() => {
    const asked = pendingFocus.current;
    pendingFocus.current = null;
    if (!asked || !(asked.sameUpdate || asked.score === Math.round(value))) return;
    const doc = typeof document === 'undefined' ? null : document;
    if (doc && !refs.current.includes(doc.activeElement)) return;
    refs.current[Math.max(0, Math.min(max, Math.round(value)) - 1)]?.focus?.();
  }, [value]);
  const star = (i: number) => (value >= i ? 'star' : value >= i - 0.5 ? 'star_half' : 'star');
  const filled = (i: number) => value >= i - 0.5;
  if (readOnly) {
    const score = (labels?.value ?? englishValue)(formatScore(value, tag, 0), max, count);
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={label ? `${label}, ${score}` : score} style={[styles.row, style]}>
        {Array.from({length: max}, (_, k) => (
          <Icon key={k} name={star(k + 1)} filled={filled(k + 1)} size={size} color={filled(k + 1) ? colors.tertiary : colors.outline} />
        ))}
        {count != null ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, marginStart: 6}]}>{formatScore(value, tag, 1)} · {tag ? new Intl.NumberFormat(tag).format(count) : count}</Text> : null}
      </View>
    );
  }
  const ask = (score: number) => {
    const asked = {score, sameUpdate: true};
    pendingFocus.current = asked;
    onChange?.(score);
    /* React has rendered an answer given during the key or press by the time this runs. */
    setTimeout(() => { asked.sameUpdate = false; }, 0);
  };
  /* A press can clear the score, which moves the tab stop away from the pressed star. Only the web has focus to keep:
     without a document the effect could not tell that focus is elsewhere. */
  const pick = (n: number) => (typeof document === 'undefined' ? onChange?.(n) : ask(n));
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
    ask(next);
  };
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label ?? 'Rating'} onKeyDown={key} style={[styles.row, style]}>
      {Array.from({length: max}, (_, k) => {
        const n = k + 1, on = Math.round(value) >= n;
        const tabStop = k === Math.max(0, Math.min(max, Math.round(value)) - 1);
        return (
          <Pressable key={n} onPress={() => pick(n)} accessibilityRole="radio"
            accessibilityState={{checked: Math.round(value) === n}} {...webProps(webAria({checked: Math.round(value) === n}))} accessibilityLabel={(labels?.star ?? englishStar)(n, max)}
            {...({ref: (el: unknown) => { refs.current[k] = el; }, tabIndex: tabStop ? 0 : -1} as object)}
            /* Pressable does Enter for a radio, not Space. A held Space picks once, and its repeats must not scroll. */
            {...({onKeyDown: (e: any) => { if (e.key === ' ') e.preventDefault(); spaceKeyHandler(() => pick(n))(e); }} as object)}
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
