import React from 'react';
import {View, Text, Pressable, TextInput, StyleSheet, I18nManager} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {TextField} from '../forms/TextField';
import {isRtlElement} from '../../rtl';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import type {PressState} from '../pressState';
import {CELL_BASIS} from './dateGrid';
import {blockedReason, inputState, isIsoDate, shouldNotifyInvalid, typedSelection} from './dateInput';

/**
 * Expressive date picker — the calendar with a selected day that takes the medium radius (shape as
 * state), and a range that paints as one continuous band between the ends. The band is the point: two
 * circles with nothing between them do not read as a range.
 *
 * The month grid is a 7-column flex wrap of fixed-size cells, computed from the month math — RN has
 * no CSS grid. `mode="input"` gives a typed field for a known date.
 *
 * Every date it shows or speaks is formatted for `locale`, and the grid starts on `firstDayOfWeek`.
 * The words that are not dates come from `labels`, English by default. A picker that hard-codes its
 * month names speaks English to every user of every app built on it, and nothing outside the
 * component can fix that.
 */
export interface DateSelection { start: string | null; end: string | null; }

/** The words the picker says that are not dates. An app passes its own translations. */
export interface DatePickerLabels {
  card: string;
  empty: string;
  previousMonth: string;
  nextMonth: string;
  toKeyboard: string;
  toCalendar: string;
  input: string;
  inputPlaceholder: string;
  /** Help text under the typed-entry field. Defaults to `inputPlaceholder`. */
  inputSupporting?: string;
  /** Error under the keyboard field when the typed text is not a real date. */
  invalid: string;
  /** Error under the typed-entry field when `isDayDisabled` blocks the date and gives no reason. */
  unavailable?: string;
  cancel: string;
  confirm: string;
}

export interface DatePickerProps {
  /** `YYYY-MM-DD` (anything after the day is ignored) or a `Date`; read as a local civil date. */
  value?: string | Date;
  rangeEnd?: string | Date;
  /** The day marked as today, in the forms `value` takes. Defaults to the device's date. A `Date` is read in the
   * device's time zone, so for another zone pass `YYYY-MM-DD`. A string that is not a real date is ignored. */
  today?: string | Date;
  range?: boolean;
  mode?: 'calendar' | 'input';
  month?: number;
  year?: number;
  /** BCP 47 tag for month names, weekday initials and spoken dates. Defaults to the runtime's. */
  locale?: string;
  /** 0 is Sunday, 1 is Monday. Shifts the header row and the leading blanks. */
  firstDayOfWeek?: number;
  labels?: Partial<DatePickerLabels>;
  /** Forces the typed-entry field into its error state, for a rule the picker cannot know (a date out of range, already booked). */
  error?: boolean;
  /** Error text under the field. Defaults to `labels.invalid`. */
  errorText?: string;
  /** Called once, with the typed text, when it becomes a full-length date that is not a real one. */
  onInvalid?: (text: string) => void;
  /** Called with `YYYY-MM-DD`. Truthy disables the day; a string is also the reason, spoken with the date. A typed date
   * it blocks shows the reason (or `labels.unavailable`) as the field's error and does not reach `onChange`. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** Called with the selection the user made. In `mode="input"`, typed text that stops being a whole real date
   * reports `start: null` (a range keeps its `end`). */
  onChange?: (selection: DateSelection) => void;
  /** Called when the user moves the calendar to another month, with the values the `year` and `month` props take
   * (January is 0). Not called on mount or when the props change. */
  onMonthChange?: (year: number, month: number) => void;
  /** The footer shows only the actions that have a handler; with neither, there is no footer. */
  onCancel?: () => void;
  onConfirm?: (selection: DateSelection) => void;
  style?: object;
}

const DEFAULT_LABELS: DatePickerLabels = {
  card: 'Choose a date',
  empty: 'Select date',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  toKeyboard: 'Switch to keyboard entry',
  toCalendar: 'Switch to calendar',
  input: 'Date',
  inputPlaceholder: 'yyyy-mm-dd',
  invalid: 'Not a valid date (yyyy-mm-dd)',
  unavailable: 'That date is not available',
  cancel: 'Cancel',
  confirm: 'OK',
};

interface Civil { y: number; m: number; d: number; }

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => y + '-' + pad(m + 1) + '-' + pad(d);
const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

/**
 * A civil date, read in local time. A string never reaches the `Date` parser: `new Date('2026-10-02')`
 * is midnight UTC, which west of Greenwich is the evening of the 1st — the calendar marked one day and
 * the app's own text said the next.
 */
function civil(v: string | Date | undefined): Civil | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : {y: v.getFullYear(), m: v.getMonth(), d: v.getDate()};
  const match = v ? /^(\d{4})-(\d{2})-(\d{2})/.exec(v) : null;
  return match ? {y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3])} : null;
}
const keyOf = (c: Civil | null) => (c ? iso(c.y, c.m, c.d) : null);

const styles = StyleSheet.create({
  card: {width: '100%', maxWidth: 360, padding: 12, gap: 8},
  head: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8},
  /* 8dp between the chevrons: each 40dp button reaches 4dp past every edge to a 48dp target, and the two reaches meet without overlapping. */
  nav: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 8},
  /* No padding of their own: each cell is one seventh of the row (`CELL_BASIS`), so seven always fit from the first frame, with no measuring. */
  dowRow: {flexDirection: 'row'},
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  cell: {alignItems: 'center', justifyContent: 'center', height: 44},
  icon: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  /* `minWidth` 48: a short label ("OK") drew a 44dp-wide button, under the minimum target. */
  action: {height: 40, minWidth: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center'},
});

const FILLED = ['single', 'start', 'end', 'mid'];

const picked0 = (start: string | null, view: {y: number; m: number}) => {
  if (!start) return null;
  const [y, m, d] = start.split('-').map(Number);
  /* `m` is missing only for a string with no dash; NaN keeps that case a mismatch, as `undefined - 1` did. */
  return y === view.y && (m ?? NaN) - 1 === view.m ? d ?? null : null;
};

export function DatePicker({value, rangeEnd, today: todayProp, range = false, mode = 'calendar', month, year, locale, firstDayOfWeek = 0,
  labels, error, errorText, onInvalid, isDayDisabled, onChange, onMonthChange, onCancel, onConfirm, style}: DatePickerProps) {
  const {colors, shape, typescale} = useTheme();
  const L = {...DEFAULT_LABELS, ...labels};
  /* Typed text lives apart from the selection: `sel` and `onChange` get a real date or `null`, never the text. Writing
     every keystroke into the selection made "2026-13-40" roll over into the header as "Tue, Feb 9". */
  const [typed, setTyped] = React.useState<string | null>(null);
  /* What `isDayDisabled` said when it refused the typed date. Kept until the text, the pick or `value` changes: asking
     again would drop the error once the date opens up, while the selection still held another one. */
  const [refused, setRefused] = React.useState<string | true | null>(null);
  const deviceDay = React.useMemo(() => civil(new Date())!, []);
  /* Read on every render, so the mark follows the prop. The month and the focused day are seeded from it once. */
  /* A string has to be a real date: month 13 would roll over into a day that `onChange` then reports as written. */
  const today = civil(typeof todayProp === 'string' && !isIsoDate(todayProp.slice(0, 10)) ? undefined : todayProp) ?? deviceDay;
  const init = civil(value) ?? today;
  const [view, setView] = React.useState({y: year ?? init.y, m: month ?? init.m});
  const [sel, setSel] = React.useState<DateSelection>({start: keyOf(civil(value)), end: keyOf(civil(rangeEnd))});
  const [entry, setEntry] = React.useState(mode);
  /* The props seed the state above, and a parent that changes them later is followed (a controlled value, a month
     chosen elsewhere, a mode switch). Skipped on mount, where the seeds already hold them. */
  /* The 40dp icon buttons and the 40dp-high text actions answer presses over 48dp (hitSlop on device, TouchTarget on the web). */
  const iconSlop = useSlop(40, 40);
  const actionSlop = useSlop(48, 40);
  const mounted = React.useRef(false);
  /* Compared as civil-day keys, not as props: an inline `new Date(...)` is a new object on every parent render and
     would wipe the user's pick each time. A parent echoing back what `onChange` just sent (a controlled picker) is
     not a change either: following it would jump a range back to its start's month and drop focus from the end day. */
  const valueKey = keyOf(civil(value));
  const endKey = keyOf(civil(rangeEnd));
  React.useEffect(() => {
    if (!mounted.current) return;
    if (valueKey === sel.start && endKey === sel.end) {
      /* The parent moved to the day already selected: a refused entry still gives way to it. */
      // eslint-disable-next-line react-hooks/set-state-in-effect -- follows a changed `value` after mount; it compares with the selection to skip the echo of this picker's own `onChange`, and must run before the month and year effect below so that those props win
      if (refused) { setTyped(null); setRefused(null); }
      return;
    }
    const c = civil(valueKey ?? undefined);
    setSel({start: valueKey, end: endKey});
    setTyped(null); setRefused(null);
    if (c) { setView({y: c.y, m: c.m}); setFocusDay(c.d); }
  }, [valueKey, endKey]);
  React.useEffect(() => {
    if (!mounted.current) return;
    setView((v) => ({y: year ?? v.y, m: month ?? v.m}));
  }, [month, year]);
  React.useEffect(() => { if (mounted.current) setEntry(mode); }, [mode]);
  React.useEffect(() => { mounted.current = true; }, []);
  const wasInvalid = React.useRef(false);
  /* A cell is a share of its row, not a measured width: a measured one is wrong on the first frame. */
  const cellW = CELL_BASIS;
  const first = ((Math.trunc(firstDayOfWeek) % 7) + 7) % 7;

  const fmt = React.useMemo(() => ({
    monthYear: new Intl.DateTimeFormat(locale, {month: 'long', year: 'numeric'}),
    weekday: new Intl.DateTimeFormat(locale, {weekday: 'narrow'}),
    heading: new Intl.DateTimeFormat(locale, {weekday: 'short', day: 'numeric', month: 'short'}),
    spoken: new Intl.DateTimeFormat(locale, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}),
  }), [locale]);
  // 4 January 2026 is a Sunday, so day 4 + n of that month is weekday n.
  const dow = Array.from({length: 7}, (_, i) => fmt.weekday.format(new Date(2026, 0, 4 + ((first + i) % 7))));

  /* Every move the user makes goes through here; prop resyncs set `view` directly, so they are not reported. */
  /* Read through a ref: two activations before a render must move two months. */
  const viewRef = React.useRef(view);
  viewRef.current = view;
  const goTo = (y: number, m: number) => {
    if (y === viewRef.current.y && m === viewRef.current.m) return;
    viewRef.current = {y, m};
    setView({y, m});
    onMonthChange?.(y, m);
  };
  const shift = (d: number) => { const {y, m} = viewRef.current; const n = m + d; goTo(y + Math.floor(n / 12), ((n % 12) + 12) % 12); };
  const pick = (day: number) => {
    const key = iso(view.y, view.m, day);
    let next: DateSelection;
    if (!range) next = {start: key, end: null};
    else if (!sel.start || sel.end) next = {start: key, end: null};
    else next = key < sel.start ? {start: key, end: sel.start} : {start: sel.start, end: key};
    /* A pick replaces whatever was typed, including a rejected date. */
    setTyped(null); wasInvalid.current = false; setRefused(null);
    setSel(next); onChange?.(next);
  };

  /* Only for typed text: a `value` the parent passes is not judged here. An accepted date is asked about on every render,
     so the field says when it becomes blocked. `onChange` follows only what the user does, never a change of answer. */
  const blocked = refused ?? (typed === null ? null : blockedReason(typed, isDayDisabled));

  /* The grid was 28–31 separate tab stops with no arrow keys. Now one roving stop: ←/→ day (mirrored
     under RTL), ↑/↓ week, Home/End week edges, PageUp/PageDown month; crossing a month edge turns the
     page and keeps focus on the matching day. */
  const [focusDay, setFocusDay] = React.useState<number>(() => (picked0(sel.start, view) ?? (view.y === today.y && view.m === today.m ? today.d : 1)));
  const cellRefs = React.useRef<Record<number, any>>({});
  const pendingFocus = React.useRef(false);
  React.useEffect(() => { if (pendingFocus.current) { pendingFocus.current = false; cellRefs.current[focusDay]?.focus?.(); } });
  const moveFocus = (y: number, m: number, d: number) => {
    const n = daysInMonth(y, m);
    goTo(y, m);
    setFocusDay(Math.max(1, Math.min(n, d)));
    pendingFocus.current = true;
  };
  const onGridKey = (day: number) => (e: any) => {
    const rtl = isRtlElement(e.currentTarget, I18nManager.isRTL);
    const step = ({ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, ArrowUp: -7, ArrowDown: 7} as Record<string, number>)[e.key];
    const base = new Date(view.y, view.m, day);
    if (step) { e.preventDefault(); base.setDate(day + step); moveFocus(base.getFullYear(), base.getMonth(), base.getDate()); return; }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const wd = (base.getDay() - first + 7) % 7;
      base.setDate(day + (e.key === 'Home' ? -wd : 6 - wd));
      moveFocus(base.getFullYear(), base.getMonth(), base.getDate());
      return;
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const n = view.m + (e.key === 'PageUp' ? -1 : 1);
      moveFocus(view.y + Math.floor(n / 12), ((n % 12) + 12) % 12, day);
    }
  };
  const lead = (new Date(view.y, view.m, 1).getDay() - first + 7) % 7;
  const count = daysInMonth(view.y, view.m);
  const todayKey = keyOf(today);
  const picked = civil(sel.start ?? undefined);
  /* A range names both ends: the heading is the only place the keyboard entry mode shows the end, or its loss. */
  const ends = range && sel.end ? civil(sel.end) : null;
  const headingOf = (c: Civil) => fmt.heading.format(new Date(c.y, c.m, c.d));

  const dayState = (key: string) => {
    if (key === sel.start) return sel.end ? 'start' : 'single';
    if (key === sel.end) return 'end';
    if (sel.start && sel.end && key > sel.start && key < sel.end) return 'mid';
    return key === todayKey ? 'today' : '';
  };

  /* The chevron glyphs depend on the reading direction of the card: read it from the card element once it is mounted
     (a `dir="rtl"` page without the React Native flag mirrors them too); the flag is the first guess and the fallback. */
  const [mirrored, setMirrored] = React.useState(I18nManager.isRTL);
  const cardRef = React.useCallback((node: unknown) => { if (node) setMirrored(isRtlElement(node, I18nManager.isRTL)); }, []);

  return (
    <View ref={cardRef} style={[styles.card, {backgroundColor: colors.surfaceContainerHigh, borderRadius: shape.extraLarge}, style]} accessibilityRole={'group' as any} accessibilityLabel={L.card}>
      <View style={styles.head}>
        <Text style={[typescale.titleLarge, {flex: 1, color: colors.onSurface}]}>
          {ends ? `${picked ? headingOf(picked) : L.empty} – ${headingOf(ends)}` : picked ? headingOf(picked) : L.empty}
        </Text>
        <Pressable onPress={() => setEntry(entry === 'calendar' ? 'input' : 'calendar')} accessibilityRole="button"
          accessibilityLabel={entry === 'calendar' ? L.toKeyboard : L.toCalendar} hitSlop={iconSlop} style={styles.icon}>
          {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={iconSlop} />
            <StateLayer color={colors.onSurfaceVariant} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Icon name={entry === 'calendar' ? 'keyboard' : 'calendar_month'} size={24} color={colors.onSurfaceVariant} />
          </>)}
        </Pressable>
      </View>
      {entry === 'calendar' ? (
        <>
          <View style={styles.nav}>
            <Text accessibilityLiveRegion="polite" style={[typescale.labelLarge, {flex: 1, color: colors.onSurfaceVariant}]}>{fmt.monthYear.format(new Date(view.y, view.m, 1))}</Text>
            <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel={L.previousMonth} hitSlop={iconSlop} style={styles.icon}>
              {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={iconSlop} />
            <StateLayer color={colors.onSurfaceVariant} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Icon name={mirrored ? 'chevron_right' : 'chevron_left'} size={24} color={colors.onSurfaceVariant} />
          </>)}
            </Pressable>
            <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel={L.nextMonth} hitSlop={iconSlop} style={styles.icon}>
              {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={iconSlop} />
            <StateLayer color={colors.onSurfaceVariant} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Icon name={mirrored ? 'chevron_left' : 'chevron_right'} size={24} color={colors.onSurfaceVariant} />
          </>)}
            </Pressable>
          </View>
          <View style={styles.dowRow}>
            {dow.map((d, i) => <View key={i} style={{width: cellW, alignItems: 'center'}}><Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{d}</Text></View>)}
          </View>
          <View style={styles.grid}>
            {Array.from({length: lead}).map((_, i) => <View key={'p' + i} style={{width: cellW, height: 44}} />)}
            {Array.from({length: count}, (_, i) => i + 1).map((day) => {
              const key = iso(view.y, view.m, day);
              const s = dayState(key);
              const on = s === 'single' || s === 'start' || s === 'end';
              const mid = s === 'mid';
              const blocked = isDayDisabled?.(key);
              /* A filled day directly above or below: the focus ring leaves a surface band between itself and that fill. */
              const filled = (n: number) => { const x = new Date(view.y, view.m, day + n); return FILLED.includes(dayState(iso(x.getFullYear(), x.getMonth(), x.getDate()))); };
              const ringGap = filled(-7) || filled(7);
              const disabled = !!blocked;
              const spoken = fmt.spoken.format(new Date(view.y, view.m, day)) + (typeof blocked === 'string' && blocked ? ', ' + blocked : '');
              // On device `accessibilityState` carries the state. On the web react-native-web no longer maps it,
              // so the state also goes out as ARIA — and as `aria-pressed`, because a button may not carry
              // `aria-selected` (axe `aria-allowed-attr`), and Chromium drops it from the accessibility tree.
              return (
                <Pressable key={day} onPress={() => { setFocusDay(day); pick(day); }} disabled={disabled} accessibilityRole="button"
                  accessibilityState={{selected: on || mid, disabled}} aria-disabled={disabled || undefined}
                  {...webProps(webAria({pressed: on || mid}))}
                  aria-current={key === todayKey ? 'date' : undefined}
                  accessibilityLabel={spoken}
                  ref={(n: any) => { cellRefs.current[day] = n; }}
                  tabIndex={day === Math.min(focusDay, count) ? 0 : -1}
                  onKeyDown={onGridKey(day)}
                  style={[styles.cell, {width: cellW}]}>
                  {({pressed, hovered, focused}: PressState) => (
                  <View style={{width: 40, height: 40, borderRadius: on ? shape.medium : shape.largeIncreased, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? colors.primary : mid ? colors.secondaryContainer : 'transparent',
                    borderWidth: s === 'today' ? 1 : 0, borderColor: colors.primary}}>
                    {/* The layer sits on the 40dp day shape, not the 44dp-high cell, and a disabled day shows none. */}
                    <StateLayer color={on ? colors.onPrimary : mid ? colors.onSecondaryContainer : colors.onSurface} radius={on ? shape.medium : shape.largeIncreased} ringGap={ringGap}
                      pressed={!disabled && pressed} hovered={!disabled && hovered} focused={!disabled && focused} />
                    <Text style={{fontSize: 14, opacity: disabled && !on ? 0.38 : 1,
                      color: on ? colors.onPrimary : mid ? colors.onSecondaryContainer : s === 'today' ? colors.primary : colors.onSurface}}>{day}</Text>
                  </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        /* M3's date input is an outlined text field with the format as supporting text. The old bare input
           had its caption floating above it as a separate Text, no focus indicator and no error state, so
           "2026-13-40" sat there looking accepted. */
        <View style={{paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8}}>
          {(() => {
            const t = typed ?? sel.start ?? '';
            const state = inputState(t, !!error);
            const bad = state === 'invalid' || !!blocked;
            const message = blocked && !(error && errorText) ? (typeof blocked === 'string' ? blocked : L.unavailable) : errorText ?? L.invalid;
            return (
              <TextField
                variant="outlined"
                label={L.input}
                value={t}
                placeholder={L.inputPlaceholder}
                keyboardType="numbers-and-punctuation"
                inputProps={{maxLength: 10}}
                error={bad}
                {...(bad ? {errorText: message} : {})}
                supporting={L.inputSupporting ?? L.inputPlaceholder}
                onChangeText={(v: string) => {
                  setTyped(v);
                  const valid = isIsoDate(v);
                  const nowInvalid = !valid && v.length >= 10;
                  if (shouldNotifyInvalid(wasInvalid.current, nowInvalid)) onInvalid?.(v);
                  wasInvalid.current = nowInvalid;
                  const reason = blockedReason(v, isDayDisabled);
                  setRefused(reason);
                  const n = typedSelection(v, sel, reason);
                  if (n) { setSel(n); onChange?.(n); }
                }}
              />
            );
          })()}
        </View>
      )}
      {(onCancel || onConfirm) && (
        <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 4}}>
          {onCancel && <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={actionSlop} style={styles.action}>
            {({pressed, hovered, focused}: PressState) => (<>
              <TouchTarget slop={actionSlop} />
              <StateLayer color={colors.primary} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
              <Text style={[typescale.labelLarge, {color: colors.primary}]}>{L.cancel}</Text>
            </>)}
          </Pressable>}
          {onConfirm && <Pressable onPress={() => onConfirm(sel)} accessibilityRole="button" hitSlop={actionSlop} style={styles.action}>
            {({pressed, hovered, focused}: PressState) => (<>
              <TouchTarget slop={actionSlop} />
              <StateLayer color={colors.primary} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
              <Text style={[typescale.labelLarge, {color: colors.primary}]}>{L.confirm}</Text>
            </>)}
          </Pressable>}
        </View>
      )}
    </View>
  );
}

export const DateRangePicker = (p: DatePickerProps) => <DatePicker {...p} range />;
