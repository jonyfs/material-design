import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, ScrollView, StyleSheet, I18nManager, Platform, useReducedMotion, useRovingFocus} from '../../rn';
import {elementDirection} from '../../rtl';
import {revealOffset} from '../navigation/tabsLayout';
import {dayNote, isBlocked, tabStop, dayBox, DAY_WIDTH, DAY_GAP, type DayAvailability, type DayWords} from './weekStripDay';
import {spaceKeyHandler} from './space-key.js';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useTheme} from '../../theme/ThemeContext';

/**
 * Pick a day from the next N — the strip above an appointment calendar.
 *
 * Booking apps almost never need a month grid: people book this week or next. A month grid costs a
 * whole screen to answer "Thursday?"; a strip of 14 days answers it in one row. Use `DatePicker` when the
 * date can be months out.
 *
 * Each day can say whether it has room (`availability`) as a mark under the number, and add a short `caption`.
 * A closed day is disabled rather than hidden — removing Sunday from the strip makes the week read as six days and
 * shifts every column the user has memorised. With `selectable` it can be chosen, so the app can say why it is closed.
 */
export interface WeekStripDay {
  date: string;
  /** `none`: nothing on offer, and not sold out. `unknown`: it could not be loaded. No value reads as `open`. */
  availability?: DayAvailability;
  /** Short text under the number, e.g. "4 free". Part of the accessible name. */
  caption?: string;
  /** A closed day that can still be chosen, to read why. Default false. */
  selectable?: boolean;
}
export interface WeekStripProps {
  days: WeekStripDay[];
  /** ISO date (YYYY-MM-DD). */
  selected?: string;
  onSelect?: (date: string) => void;
  locale?: string;
  /** Replaces the status words said after the date. A missing word keeps its English default. */
  labels?: DayWords;
  /** `scroll` (default): 56dp days in a row that scrolls. `fit`: the days share the width, wrapping when the text is too large for one row. */
  layout?: 'scroll' | 'fit';
  /** Accessible name of the radiogroup, for example "Appointment day". */
  accessibilityLabel?: string;
  style?: object;
}

/** The narrowest a day of the `fit` layout gets; larger text widens a day by its content, and the row then wraps. */
const FIT_MIN = 36;

export function WeekStrip({days = [], selected, onSelect, locale, labels, layout = 'scroll', accessibilityLabel, style}: WeekStripProps) {
  const {colors, typescale, shape, state} = useTheme();
  const fit = layout === 'fit';
  const wd = React.useMemo(() => new Intl.DateTimeFormat(locale, {weekday: 'short'}), [locale]);
  /* The name starts with the visible weekday and day, so axe sees the drawn text in it ("Mon 14 January, open"). */
  const monthLong = React.useMemo(() => new Intl.DateTimeFormat(locale, {month: 'long'}), [locale]);
  const DOT = {open: colors.primary, few: colors.tertiary, full: colors.outlineVariant, closed: 'transparent', none: colors.onSurfaceVariant, unknown: 'transparent'};
  /* One choice from a row of days: a radiogroup with roving focus, as SegmentedList (#206). It was a tablist whose
     every day was a tab stop with no arrow keys, so a 14-day strip cost 14 Tabs. Now the chosen day (or the first
     open one) is the only tab stop; arrows move focus and select, skipping closed days; Space selects. */
  const blockedAt = (i: number) => isBlocked(days[i]);
  const roving = useRovingFocus(days.length, {active: tabStop(days, selected), isDisabled: blockedAt,
    onMove: (i) => { const d = days[i]; if (d) onSelect?.(d.date); }});

  /* The scrolling strip brings the chosen day into view, once per choice: a later render must not pull it back from
     where the user scrolled. The first time it jumps; after that it scrolls, or jumps under reduced motion. */
  const reduced = useReducedMotion();
  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrolledTo = React.useRef<number | undefined>(undefined);
  const revealed = React.useRef<string | undefined>(undefined);
  const [viewport, setViewport] = React.useState(0);
  const index = days.findIndex((d) => d.date === selected);
  const count = days.length;
  const first = days[0]?.date;
  React.useEffect(() => {
    /* With no days there is nothing laid out: whatever arrives next is how the strip opens, so it jumps. */
    if (fit || !count) { revealed.current = undefined; scrolledTo.current = undefined; return; }
    const key = `${selected} ${index} ${count} ${first}`;
    if (!viewport || revealed.current === key) return;
    const initial = revealed.current === undefined;
    revealed.current = key;
    if (index < 0) return;
    /* On the web read the live position and direction. Right to left `scrollLeft` runs from -max to 0; `base` turns it
       into the distance from the left edge. */
    const node: any = Platform.OS === 'web' ? scroller.current?.getScrollableNode?.() : undefined;
    const rtl = node ? elementDirection(node) === 'rtl' : I18nManager.isRTL;
    const box = dayBox({index, count, rtl});
    const max = Math.max(0, box.content - viewport);
    const base = node && rtl ? max : 0;
    const offset = node ? node.scrollLeft + base : scrolledTo.current ?? (rtl ? max : 0);
    const to = revealOffset({...box, viewport, offset});
    if (to !== undefined) scroller.current?.scrollTo({x: to - base, animated: !initial && !reduced});
  }, [fit, selected, index, count, first, viewport, reduced]);

  const group = {accessibilityRole: 'radiogroup' as const, role: 'radiogroup' as const, accessibilityLabel};
  const items = days.map((d, i) => {
    const dt = new Date(d.date + 'T12:00:00');
    const availability = d.availability || 'open';
    const on = d.date === selected;
    const off = availability === 'closed' || availability === 'full' || availability === 'none' || availability === 'unknown';
    const closed = availability === 'closed';
    /* A blocked day is disabled with the M3 tones, not a faded root (#210): weekday and date are on-surface at 38%,
       each faded once, and it never shows the selected fill. A selectable closed day is enabled, so it keeps a full
       tone and its number is struck through instead. */
    const blocked = isBlocked(d);
    const sel = on && !blocked;
    const fade = blocked ? {opacity: state.disabledContent} : null;
    const quiet = sel ? colors.onPrimary : blocked ? colors.onSurface : colors.onSurfaceVariant;
    const mark = sel ? colors.onPrimary : DOT[availability];
    const rv = roving(i);
    return (
      <Pressable
        key={d.date}
        onPress={() => onSelect?.(d.date)}
        disabled={blocked}
        accessibilityRole="radio"
        accessibilityState={{checked: sel, disabled: blocked}}
        {...webProps({role: 'radio', ...webAria({checked: sel, disabled: blocked || undefined})})}
        {...({ref: rv.ref, tabIndex: blocked ? -1 : rv.tabIndex,
          /* A blocked day never takes the roving index: a pointer focus on it would leave the group with no tab stop. */
          onFocus: blocked ? undefined : rv.onFocus, onBlur: rv.onBlur,
          /* A day that closed while focused still takes the arrows, to leave it. */
          onKeyDown: (e: any) => { if (!blocked) spaceKeyHandler(() => onSelect?.(d.date))(e); rv.onKeyDown(e); }} as object)}
        accessibilityLabel={`${wd.format(dt).replace('.', '')} ${dt.getDate()} ${monthLong.format(dt)}${d.caption ? `, ${d.caption}` : ''}${dayNote(availability, labels)}`}
        style={({focused}: PressState) => [styles.day, fit ? [styles.fitDay, {minWidth: FIT_MIN}] : null, {borderRadius: shape.large},
          sel ? {backgroundColor: colors.primary} : null,
          /* The focus ring reaches past the day: draw it over the neighbours, which are close when the days share the width. */
          fit && focused ? {zIndex: 1} : null]}>
        {({pressed, hovered, focused}: PressState) => (<>
        {blocked ? null : <StateLayer color={sel ? colors.onPrimary : colors.onSurface} radius={shape.large} pressed={pressed} hovered={hovered} focused={focused} />}
        <Text style={[typescale.labelMedium, {color: quiet, textTransform: 'capitalize'}, fade]}>
          {wd.format(dt).replace('.', '') + ' '}
        </Text>
        <Text style={[typescale.titleLarge, {color: sel ? colors.onPrimary : blocked ? colors.onSurface : off ? colors.onSurfaceVariant : colors.onSurface},
          closed && !blocked ? styles.struck : null, fade]}>{d.caption ? `${dt.getDate()} ` : dt.getDate()}</Text>
        {d.caption ? <Text style={[typescale.labelSmall, styles.caption, {color: quiet}, fade]}>{d.caption}</Text> : null}
        {/* The shape says what the colour says: a dot, a dash for nothing on offer, a ring for not loaded. */}
        <View testID="day-mark" style={[styles.dot,
          availability === 'none' ? styles.dash : availability === 'unknown' ? [styles.ring, {borderColor: sel ? colors.onPrimary : colors.onSurfaceVariant}] : null,
          {backgroundColor: availability === 'unknown' ? 'transparent' : mark}]} />
        </>)}
      </Pressable>
    );
  });

  if (fit) return <View {...group} style={[styles.row, styles.fitRow, style]}>{items}</View>;
  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} {...group} style={style}
      onLayout={(e: any) => setViewport(e.nativeEvent.layout.width)}
      onScroll={(e: any) => { scrolledTo.current = e.nativeEvent.contentOffset.x; }}
      scrollEventThrottle={16}
      contentContainerStyle={styles.row}>
      {items}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /* 6dp above and below: the ScrollView clips, and the focus ring reaches 5dp outside a day. */
  row: {gap: DAY_GAP, paddingVertical: 6},
  day: {width: DAY_WIDTH, paddingVertical: 10, alignItems: 'center', gap: 2},
  fitRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 2},
  fitDay: {width: 'auto', flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: 48},
  caption: {textAlign: 'center'},
  struck: {textDecorationLine: 'line-through'},
  dot: {width: 6, height: 6, borderRadius: 3, marginTop: 4},
  dash: {width: 12, height: 2, borderRadius: 1, marginVertical: 0, marginTop: 6, marginBottom: 2},
  ring: {borderWidth: 1.5},
});
