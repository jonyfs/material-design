import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, ScrollView, StyleSheet, useRovingFocus} from '../../rn';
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
 * Each day can say whether it has room (`availability`) as a dot under the number. A closed day is
 * disabled rather than hidden — removing Sunday from the strip makes the week read as six days and shifts
 * every column the user has memorised.
 */
export interface WeekStripDay { date: string; availability?: 'open' | 'few' | 'full' | 'closed'; }
export interface WeekStripProps {
  days: WeekStripDay[];
  /** ISO date (YYYY-MM-DD). */
  selected?: string;
  onSelect?: (date: string) => void;
  locale?: string;
  /** Accessible name of the radiogroup, for example "Appointment day". */
  accessibilityLabel?: string;
  style?: object;
}

export function WeekStrip({days = [], selected, onSelect, locale, accessibilityLabel, style}: WeekStripProps) {
  const {colors, typescale, shape, state} = useTheme();
  const wd = React.useMemo(() => new Intl.DateTimeFormat(locale, {weekday: 'short'}), [locale]);
  /* The name starts with the visible weekday and day, so axe sees the drawn text in it ("Mon 14 January, open"). */
  const monthLong = React.useMemo(() => new Intl.DateTimeFormat(locale, {month: 'long'}), [locale]);
  const DOT = {open: colors.primary, few: colors.tertiary, full: colors.outlineVariant, closed: 'transparent'};
  const NOTE = {open: '', few: ', few times left', full: ', fully booked', closed: ', closed'};
  /* One choice from a row of days: a radiogroup with roving focus, as SegmentedList (#206). It was a tablist whose
     every day was a tab stop with no arrow keys, so a 14-day strip cost 14 Tabs. Now the chosen day (or the first
     open one) is the only tab stop; arrows move focus and select, skipping closed days; Space selects. */
  const isClosed = (i: number) => days[i]?.availability === 'closed';
  const firstOpen = Math.max(0, days.findIndex((d) => d.availability !== 'closed'));
  const chosen = days.findIndex((d) => d.date === selected && d.availability !== 'closed');
  const roving = useRovingFocus(days.length, {active: chosen >= 0 ? chosen : firstOpen, isDisabled: isClosed,
    onMove: (i) => { const d = days[i]; if (d) onSelect?.(d.date); }});
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" role="radiogroup"
      accessibilityLabel={accessibilityLabel} style={style}
      contentContainerStyle={styles.row}>
      {days.map((d, i) => {
        const dt = new Date(d.date + 'T12:00:00');
        const on = d.date === selected;
        const off = d.availability === 'closed' || d.availability === 'full';
        /* A closed day is disabled with the M3 tones, not a faded root (#210): weekday and date are on-surface at
           38%, each faded once, and a closed day never shows the selected fill. */
        const closed = d.availability === 'closed';
        const sel = on && !closed;
        const fade = closed ? {opacity: state.disabledContent} : null;
        const rv = roving(i);
        return (
          <Pressable
            key={d.date}
            onPress={() => onSelect?.(d.date)}
            disabled={closed}
            accessibilityRole="radio"
            accessibilityState={{checked: sel, disabled: closed}}
            {...webProps({role: 'radio', ...webAria({checked: sel, disabled: closed || undefined})})}
            {...({ref: rv.ref, tabIndex: closed ? -1 : rv.tabIndex,
              /* A closed day never takes the roving index: a pointer focus on it would leave the group with no tab stop. */
              onFocus: closed ? undefined : rv.onFocus, onBlur: rv.onBlur,
              onKeyDown: (e: any) => { if (closed) return; spaceKeyHandler(() => onSelect?.(d.date))(e); rv.onKeyDown(e); }} as object)}
            accessibilityLabel={`${wd.format(dt).replace('.', '')} ${dt.getDate()} ${monthLong.format(dt)}${NOTE[d.availability || 'open']}`}
            style={[styles.day, {borderRadius: shape.large}, sel ? {backgroundColor: colors.primary} : null]}>
            {({pressed, hovered, focused}: PressState) => (<>
            {closed ? null : <StateLayer color={sel ? colors.onPrimary : colors.onSurface} radius={shape.large} pressed={pressed} hovered={hovered} focused={focused} />}
            <Text style={[typescale.labelMedium, {color: sel ? colors.onPrimary : closed ? colors.onSurface : colors.onSurfaceVariant, textTransform: 'capitalize'}, fade]}>
              {wd.format(dt).replace('.', '') + ' '}
            </Text>
            <Text style={[typescale.titleLarge, {color: sel ? colors.onPrimary : closed ? colors.onSurface : off ? colors.onSurfaceVariant : colors.onSurface}, fade]}>{dt.getDate()}</Text>
            <View style={[styles.dot, {backgroundColor: sel ? colors.onPrimary : DOT[d.availability || 'open']}]} />
            </>)}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /* 6dp above and below: the ScrollView clips, and the focus ring reaches 5dp outside a day. */
  row: {gap: 6, paddingVertical: 6},
  day: {width: 56, paddingVertical: 10, alignItems: 'center', gap: 2},
  dot: {width: 6, height: 6, borderRadius: 3, marginTop: 4},
});
