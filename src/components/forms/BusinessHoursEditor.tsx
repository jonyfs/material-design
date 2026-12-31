import React from 'react';
import {View, Text, TextInput, Pressable, StyleSheet, Platform} from '../../rn';
import {inputCaret, inputFocusReset} from '../core/focusReset.js';
import {useTheme} from '../../theme/ThemeContext';
import {Switch} from './Switch';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {Button} from '../buttons/Button';
import {withAlpha} from './TextField';
import {TouchTarget, useSlop} from '../TouchTarget';
import {MIN_TARGET} from '../targetSlop';

/** Gap between the interval row and the links under it, in dp. */
const BODY_GAP = 8;
/** Height of a time box. */
const TIME_HEIGHT = 44;
/** What a time box claims above and below itself to reach the 48dp minimum. */
const TIME_REACH = (MIN_TARGET - TIME_HEIGHT) / 2;
/** What the links may claim upward: the gap minus the reach the time boxes above already use. */
const LINK_TOP_CAP = BODY_GAP - TIME_REACH;

/**
 * Opening hours for each weekday, with breaks — the shop's base availability.
 *
 * A day is a list of intervals, not one open/close pair, because the most common real schedule is
 * "09:00–12:00, 13:30–19:00": a lunch break modelled as a second interval is what every booking engine
 * downstream needs anyway. "Copy to weekdays" exists because a shop sets Monday and then wants the same
 * five times; making them type it five times is where typos in Thursday come from.
 *
 * Times are typed (HH:MM, 24h), validated per interval, and an interval that ends before it starts or
 * overlaps the previous one is flagged on that row in words — "Ends before it starts" — not by colour
 * alone. Days start Monday; pass `weekdays` in the shop's locale order to change that.
 */
export interface Interval { start: string; end: string; }
export interface DayHours { open: boolean; intervals: Interval[]; }
export interface BusinessHoursEditorProps {
  /** Seven entries, Monday first unless `weekdays` says otherwise. */
  value: DayHours[];
  onChange?: (v: DayHours[]) => void;
  weekdays?: string[];
  labels?: {closed?: string; addBreak?: string; copy?: string; endsBefore?: string; overlaps?: string; invalid?: string};
  /** Read-only view of the hours: inputs, switches and buttons disabled with the M3 disabled tones. */
  disabled?: boolean;
  style?: object;
}

const RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = (t: string) => (RE.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : NaN);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Per-interval problems for one day, or null when valid. Exported so the server can share the rule. */
export function validateDay(day: DayHours): (null | 'invalid' | 'endsBefore' | 'overlaps')[] {
  let prevEnd = -1;
  return day.intervals.map((iv) => {
    const s = mins(iv.start), e = mins(iv.end);
    if (isNaN(s) || isNaN(e)) return 'invalid';
    if (e <= s) return 'endsBefore';
    const bad = s < prevEnd ? 'overlaps' : null;
    prevEnd = e;
    return bad;
  });
}

function TimeBox({value, onChangeText, label, error, describedBy, disabled = false}: {value: string; onChangeText: (t: string) => void; label: string; error: boolean; describedBy?: string | undefined; disabled?: boolean}) {
  const {colors, typescale, shape} = useTheme();
  const [focused, setFocused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const input = React.useRef<any>(null);
  /* The field is 44dp tall: 2dp above and below reach 48dp. The invisible target belongs to a wrapper that is not a
     tab stop and hands the press to the input, so a tap just above or below the box still focuses it. */
  const slop = useSlop(84, TIME_HEIGHT, {y: TIME_REACH});
  const fmt = (t: string) => { const d = t.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; };
  /* The invisible target is web-only, so the Pressable that carries it is too; on device the input is the only node
     and takes the slop as its own hitSlop. */
  const field = (
    <>
    {disabled ? null : <TouchTarget slop={slop} />}
    <TextInput
      ref={input}
      value={value}
      onChangeText={(t) => onChangeText(fmt(t))}
      keyboardType="number-pad"
      maxLength={5}
      hitSlop={Platform.OS === 'web' || disabled ? undefined : slop}
      accessibilityLabel={label}
      selectTextOnFocus
      editable={!disabled}
      cursorColor={error ? colors.error : colors.primary}
      aria-invalid={error || undefined}
      aria-describedby={describedBy}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      placeholder="00:00"
      placeholderTextColor={colors.onSurfaceVariant}
      style={[typescale.bodyLarge, styles.time, {color: disabled ? withAlpha(colors.onSurface, 0.38) : colors.onSurface, borderRadius: shape.extraSmall,
        /* Same 1 → 3dp focus indicator as the outlined TextField; box-sizing keeps the box still. */
        borderColor: disabled ? withAlpha(colors.onSurface, 0.12) : error ? colors.error : focused ? colors.primary : hovered ? colors.onSurface : colors.outline,
        borderWidth: focused ? 3 : error ? 2 : 1, fontVariant: ['tabular-nums']}, inputFocusReset(Platform.OS === 'web'), inputCaret(Platform.OS === 'web', error ? colors.error : colors.primary)]}
    />
    </>
  );
  return Platform.OS === 'web'
    ? <Pressable accessible={false} focusable={false} disabled={disabled} onPress={() => input.current?.focus?.()}>{field}</Pressable>
    : field;
}

let uidSeq = 0;

export function BusinessHoursEditor({value = [], onChange, weekdays = DAYS, labels = {}, disabled = false, style}: BusinessHoursEditorProps) {
  const {colors, typescale} = useTheme();
  /* Web: each interval's error line is linked to its two time boxes, so it is read on focus (RN has no describedby). */
  const uid = React.useMemo(() => 'bhe-' + ++uidSeq, []);
  const errId = (i: number, k: number) => uid + '-' + i + '-' + k;
  const L = {closed: 'Closed', addBreak: 'Add break', copy: 'Copy to weekdays', endsBefore: 'Ends before it starts', overlaps: 'Overlaps the previous interval', invalid: 'Use HH:MM', ...labels};
  const set = (i: number, d: DayHours) => onChange?.(value.map((x, k) => (k === i ? d : x)));
  const copyToWeekdays = (i: number) => {
    const src = value[i];
    onChange?.(value.map((x, k) => (k < 5 && src ? {open: src.open, intervals: src.intervals.map((iv) => ({...iv}))} : x)));
  };
  return (
    <View style={[styles.root, style]}>
      {value.map((day, i) => {
        const problems = validateDay(day);
        return (
          <View key={i} style={[styles.day, i ? {borderTopWidth: 1, borderTopColor: colors.outlineVariant} : null]}>
            <View style={styles.head}>
              <Text style={[typescale.titleSmall, styles.name, {color: colors.onSurface}]}>{weekdays[i]}</Text>
              <Switch value={day.open} disabled={disabled} accessibilityLabel={weekdays[i] + ' open'}
                onValueChange={(open) => set(i, {...day, open, intervals: open && !day.intervals.length ? [{start: '09:00', end: '18:00'}] : day.intervals})} />
            </View>
            {day.open ? (
              <View style={styles.body}>
                {day.intervals.map((iv, k) => (
                  <View key={k}>
                    <View style={styles.row}>
                      <TimeBox value={iv.start} label={weekdays[i] + ' interval ' + (k + 1) + ' start'} error={!!problems[k]} disabled={disabled}
                        describedBy={problems[k] && Platform.OS === 'web' ? errId(i, k) : undefined}
                        onChangeText={(t) => set(i, {...day, intervals: day.intervals.map((x, j) => (j === k ? {...x, start: t} : x))})} />
                      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>–</Text>
                      <TimeBox value={iv.end} label={weekdays[i] + ' interval ' + (k + 1) + ' end'} error={!!problems[k]} disabled={disabled}
                        describedBy={problems[k] && Platform.OS === 'web' ? errId(i, k) : undefined}
                        onChangeText={(t) => set(i, {...day, intervals: day.intervals.map((x, j) => (j === k ? {...x, end: t} : x))})} />
                      {day.intervals.length > 1 && !disabled ? (
                        <IconButton variant="standard" icon={<Icon name="close" />} accessibilityLabel={'Remove interval ' + (k + 1)}
                          onPress={() => set(i, {...day, intervals: day.intervals.filter((_, j) => j !== k)})} />
                      ) : null}
                    </View>
                    {problems[k] ? <Text nativeID={errId(i, k)} accessibilityLiveRegion="polite" style={[typescale.bodySmall, {color: colors.error, marginTop: 4}]}>{L[problems[k]]}</Text> : null}
                  </View>
                ))}
                {disabled ? null : <View style={styles.links}>
                  {/* The row above is BODY_GAP away and its time boxes need TIME_REACH of that to reach 48dp, so reach up at most LINK_TOP_CAP. */}
                  <Button variant="text" icon={<Icon name="add" />} maxSlop={{top: LINK_TOP_CAP}}
                    onPress={() => { const last = day.intervals[day.intervals.length - 1]; set(i, {...day, intervals: [...day.intervals, {start: last ? last.end : '13:00', end: '19:00'}]}); }}>
                    {L.addBreak}
                  </Button>
                  {i === 0 ? <Button variant="text" icon={<Icon name="content_copy" />} maxSlop={{top: LINK_TOP_CAP}} onPress={() => copyToWeekdays(0)}>{L.copy}</Button> : null}
                </View>}
              </View>
            ) : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{L.closed}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  day: {paddingVertical: 12, gap: 8},
  head: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  name: {flex: 1},
  body: {gap: BODY_GAP},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  time: {width: 84, height: TIME_HEIGHT, textAlign: 'center', paddingHorizontal: 8},
  links: {flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginStart: -12},
});
