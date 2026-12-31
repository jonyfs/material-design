import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, TextInput, StyleSheet, Platform} from '../../rn';
import {inputFocusReset} from '../core/focusReset.js';
import {dialTickAt, dialHourAt, dialPressPoint, OUTER_12, OUTER_24, INNER_24} from './dialHit.js';
import {normalizeTime, convertTime, hourFits, nearestMinuteTick, DEFAULT_HOUR, DEFAULT_MINUTE} from './timeValue';
import type {HourCycle} from './timeValue';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {Icon} from '../core/Icon';
import {TouchTarget, useSlop} from '../TouchTarget';
import type {PressState} from '../pressState';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * One time unit typed on the keyboard. Before this it was a bare input showing `pad(value)` and parsing
 * every keystroke: typing "1" after "09" produced 91, there was no limit, and focus showed only as a ring
 * floating outside the box. Now the box takes M3's selected-unit look while focused (primaryContainer,
 * 2dp primary), the text is selected on focus so it is retyped, input is two digits, and the value is
 * clamped when the field is left.
 */
function UnitInput({value, min, max, label, onCommit}: {value: number; min: number; max: number; label: string; onCommit: (n: number) => void}) {
  const {colors, typescale, shape} = useTheme();
  const [draft, setDraft] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);
  const commit = () => {
    if (draft != null) { const n = parseInt(draft, 10); if (!isNaN(n)) onCommit(Math.min(max, Math.max(min, n))); setDraft(null); }
  };
  return (
    <View style={{alignItems: 'center', gap: 6, flexShrink: 1, flexGrow: 1, flexBasis: 0, minWidth: 0, maxWidth: 96}}>
      <TextInput
        value={draft ?? pad(value)}
        onChangeText={(t: string) => setDraft(t.replace(/\D/g, '').slice(0, 2))}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); commit(); }}
        onSubmitEditing={commit}
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        focusRing={false}
        cursorColor={colors.primary}
        accessibilityLabel={label}
        style={[{width: '100%', height: 72, textAlign: 'center', fontSize: 45, lineHeight: 52, borderRadius: shape.small, fontVariant: ['tabular-nums'],
          borderWidth: focused ? 2 : 0, borderColor: colors.primary,
          backgroundColor: focused ? colors.primaryContainer : colors.surfaceContainerHighest,
          color: focused ? colors.onPrimaryContainer : colors.onSurface}, inputFocusReset(Platform.OS === 'web')]} />
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{label}</Text>
    </View>
  );
}

/**
 * Expressive time picker — the readout with hour/minute as large emphasized numerals in tonal chips,
 * an AM/PM toggle, and a mode switch between dial and keyboard entry.
 *
 * `hourCycle="h23"` is the 24-hour clock: hours run 0-23, there is no AM/PM toggle, and the hour dial has two
 * rings (00-11 outside, 12-23 inside), as Material's 24-hour face does. Every word it shows or speaks comes
 * from `labels`, English by default.
 *
 * The DIAL is the one piece that needs trigonometry rather than layout: the tick positions are
 * placed with absolute left/top computed from the angle (RN has no CSS transform-origin rotation the
 * web dial used). It is functional — tap a tick to set the value; a drag-around-the-dial gesture is
 * a PanResponder in your app. The keyboard mode is two TextInputs, which is the reliable path on
 * device anyway.
 *
 * `mode="input"` REPLACES the readout with the fields; it used to add them below it, leaving two
 * hour/minute controls showing the same time in one card with no way to tell which was authoritative
 * (they were separate nodes, so typing in one did not move the other). The AM/PM toggle is rendered
 * once and shared, because it belongs to the value and not to either entry method.
 */
/** The words the picker says. An app passes its own translations. */
export interface TimePickerLabels {
  /** Accessible name of the whole picker. */
  card: string;
  /** Caption of the hour field and name of the hour dial. */
  hour: string;
  /** Caption of the minute field and name of the minute dial. */
  minute: string;
  selectHour: string;
  selectMinute: string;
  /** Name of the hour or minute chip. `label` is `selectHour` or `selectMinute`; keep `value`, the text the chip shows, in it. */
  unitButton: (label: string, value: string) => string;
  /** Name of a number on the dial. `label` is `hour` or `minute`; keep `value` in it. */
  dialNumber: (label: string, value: string) => string;
  /** Text of the two halves of the 12-hour toggle. The reported `period` stays `AM` or `PM`. */
  am: string;
  pm: string;
  toKeyboard: string;
  toDial: string;
  cancel: string;
  confirm: string;
}

const DEFAULT_LABELS: TimePickerLabels = {
  card: 'Choose a time',
  hour: 'Hour',
  minute: 'Minute',
  selectHour: 'Select hour',
  selectMinute: 'Select minute',
  unitButton: (label, value) => `${label}, currently ${value}`,
  dialNumber: (label, value) => `${label} ${value}`,
  am: 'AM',
  pm: 'PM',
  toKeyboard: 'Switch to keyboard entry',
  toDial: 'Switch to dial',
  cancel: 'Cancel',
  confirm: 'OK',
};

export interface TimePickerProps {
  /** 1-12 on the 12-hour clock, 0-23 on the 24-hour one. */
  hour?: number;
  minute?: number;
  /** Ignored when `hourCycle` is `h23`. */
  period?: 'AM' | 'PM';
  mode?: 'dial' | 'input';
  /** `h12` (default) shows hours 1-12 with AM/PM; `h23` shows hours 0-23 without it. */
  hourCycle?: HourCycle;
  labels?: Partial<TimePickerLabels>;
  /**
   * Called when the user changes the time (a dial number, a typed unit, AM/PM). It is NOT called when the picker
   * normalizes a prop (on the 12-hour clock hour 13 shows as 12; NaN shows as the default), so a controlled parent can still hold the raw value
   * it passed. Read the time from `onConfirm`, which always receives the normalized value the picker shows.
   */
  onChange?: (value: {hour: number; minute: number; period: string}) => void;
  /** The Cancel and OK actions. They rendered with no handler, so neither did anything. */
  onCancel?: () => void;
  /**
   * The source of truth for the chosen time: the normalized value shown when OK is pressed (hour 1-12, or 0-23
   * with `h23`; minute 0-59; AM or PM). With `h23` the hour is already the 24-hour one and `period` only says which
   * half of the day it falls in, so do not add 12 for PM. `onChange` reports the same shape.
   */
  onConfirm?: (value: {hour: number; minute: number; period: string}) => void;
  style?: object;
}

const styles = StyleSheet.create({
  card: {width: '100%', maxWidth: 328, padding: 24, gap: 20},
  readout: {flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch'},
  unit: {flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, maxWidth: 96, height: 80, alignItems: 'center', justifyContent: 'center'},
  colon: {fontSize: 56, lineHeight: 64, flexShrink: 0},
  period: {flexShrink: 0, overflow: 'hidden', borderWidth: 1},
  periodBtn: {width: 52, height: 48, alignItems: 'center', justifyContent: 'center'},
  /* Width follows the card (up to 256) and the ticks are placed in percent, so the dial never forces a sideways scroll on a narrow screen. */
  dial: {width: '100%', maxWidth: 256, aspectRatio: 1, borderRadius: 128, alignSelf: 'center'},
  surface: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  tick: {position: 'absolute', width: 40, height: 40, marginLeft: -20, marginTop: -20, alignItems: 'center', justifyContent: 'center'},
  /* The 24-hour inner ring: its numbers are 29dp apart, and 26dp circles do not reach into a neighbour. */
  innerTick: {width: 26, height: 26, marginLeft: -13, marginTop: -13},
});

export function TimePicker({hour = DEFAULT_HOUR, minute = DEFAULT_MINUTE, period = 'AM', mode = 'dial', hourCycle = 'h12', labels, onChange, onCancel, onConfirm, style}: TimePickerProps) {
  const {colors, typescale, shape} = useTheme();
  const L = {...DEFAULT_LABELS, ...labels};
  const h23 = hourCycle === 'h23';
  const [unit, setUnit] = React.useState('hour');
  const [entry, setEntry] = React.useState(mode);
  /* Cancel and OK are 40dp text buttons, at least 48dp wide: reach 48dp tall with 4dp above and below, never sideways
     into each other. hitSlop does it on device; TouchTarget on the web, where hitSlop is ignored. */
  const actionSlop = useSlop(48, 40, {x: 0, y: 4});
  /* Props are normalized (timeValue.ts): hour 1-12 (0-23 with h23), minute 0-59, period AM or PM; NaN falls back to the default.
     Not through `set`, so normalizing never fires onChange on its own. */
  const [st, setSt] = React.useState<{hour: number; minute: number; period: string}>(() => normalizeTime({hour, minute, period}, hourCycle));
  /* Seeded once, then it ignored new props; a parent that reset the time saw no change. */
  /* A change of clock alone carries the shown time to the new clock: a time the user picked, or props that are hours of
     the old clock (a parent that stored what `onChange` reported). Only an hour the old clock could not show, like 15 on
     `h12`, is read again on the new one. */
  const seen = React.useRef({hour, minute, period, hourCycle});
  React.useEffect(() => {
    const from = seen.current;
    seen.current = {hour, minute, period, hourCycle};
    const onlyClock = from.hourCycle !== hourCycle && Object.is(from.hour, hour) && Object.is(from.minute, minute) && from.period === period;
    setSt((now) => {
      const given = normalizeTime(from, from.hourCycle);
      const picked = now.hour !== given.hour || now.minute !== given.minute || now.period !== given.period;
      return onlyClock && (picked || hourFits(from.hour, from.hourCycle)) ? convertTime(now, hourCycle) : normalizeTime({hour, minute, period}, hourCycle);
    });
  }, [hour, minute, period, hourCycle]);
  /* Normalized here too: it keeps `period` in step with a 24-hour hour, and reads a typed 00 as 12 on the 12-hour clock. */
  const set = (patch: Partial<typeof st>) => { const n = normalizeTime({...st, ...patch}, hourCycle); setSt(n); onChange?.(n); };

  const twoRings = h23 && unit === 'hour';
  const ring = unit === 'minute' ? Array.from({length: 12}, (_, i) => i * 5)
    : h23 ? Array.from({length: 24}, (_, i) => i)
    : Array.from({length: 12}, (_, i) => i || 12); // 12 at the top, as on a clock
  /* A minute between ticks (32) keeps its value; the dial highlights the nearest tick (30) so one number is always
     marked. Only a tick equal to the value reports pressed: "Minute 30, pressed" at 32 would be the wrong state. */
  const exactValue = unit === 'hour' ? st.hour : st.minute;
  const activeValue = unit === 'hour' ? st.hour : nearestMinuteTick(st.minute);
  /* One touch surface for the whole dial: a press that misses a number's own box goes to the nearest number. Each
     number keeps its 40dp box; no number reaches into a neighbour, so nothing is stolen. Measured on the dial's own width. */
  const [dialWidth, setDialWidth] = React.useState(0);
  const pressDialAt = ({width, x, y}: {width: number; x: number; y: number}) => {
    const i = (twoRings ? dialHourAt : dialTickAt)(width, x, y);
    if (i < 0) return; // the centre and the area outside the ring band answer no number
    set(unit === 'hour' ? {hour: ring[i]!} : {minute: ring[i]!});
  };

  const unitChip = (u: string, val: number, label: string) => (
    <Pressable onPress={() => setUnit(u)} accessibilityRole="button" accessibilityState={{selected: unit === u}} {...webProps(webAria({pressed: unit === u}))}
      accessibilityLabel={L.unitButton(label, pad(val))}
      style={[styles.unit, {borderRadius: shape.small, backgroundColor: unit === u ? colors.primaryContainer : colors.surfaceContainerHighest}]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={unit === u ? colors.onPrimaryContainer : colors.onSurface} radius={shape.small} pressed={pressed} hovered={hovered} focused={focused} />
        <Text style={{fontSize: 40, lineHeight: 48, color: unit === u ? colors.onPrimaryContainer : colors.onSurface}}>{pad(val)}</Text>
      </>)}
    </Pressable>
  );

  /* `role="none"` with a label is a contradiction: presentation removes the element from the tree, so
     the accessible name is discarded and the control ends up with no name at all. `group` is a real
     role that takes one. */
  return (
    <View style={[styles.card, {backgroundColor: colors.surfaceContainerHigh, borderRadius: shape.extraLarge}, style]}
      /* Cast through `Role`: 'group' is in RN's `Role` union and react-native-web renders it, but not
         in the `AccessibilityRole` union this prop is typed with. The value is unchanged. */
      accessibilityRole={'group' as Role as AccessibilityRole} accessibilityLabel={L.card}>
      {/* Without the AM/PM toggle the two units would sit to one side. */}
      <View style={[styles.readout, h23 ? {justifyContent: 'center'} : null]}>
        {entry === 'dial' ? (
          <>
            {unitChip('hour', st.hour, L.selectHour)}
            <Text style={[styles.colon, {color: colors.onSurface}]}>:</Text>
            {unitChip('minute', st.minute, L.selectMinute)}
          </>
        ) : (
          <>
            {/* min 0 so a typed 00 reaches normalizeTime: midnight with h23, else 12, like the `hour` prop. */}
            <UnitInput value={st.hour} min={0} max={h23 ? 23 : 12} label={L.hour} onCommit={(n) => set({hour: n})} />
            <Text style={[styles.colon, {color: colors.onSurface, marginBottom: 22}]}>:</Text>
            <UnitInput value={st.minute} min={0} max={59} label={L.minute} onCommit={(n) => set({minute: n})} />
          </>
        )}
        {h23 ? null : (
          <View style={[styles.period, {borderRadius: shape.small, borderColor: colors.outline}]}>
            {(['AM', 'PM'] as const).map((p) => (
              <Pressable key={p} onPress={() => set({period: p})} accessibilityRole="button" accessibilityState={{selected: st.period === p}} {...webProps(webAria({pressed: st.period === p}))}
                style={[styles.periodBtn, st.period === p ? {backgroundColor: colors.tertiaryContainer} : null]}>
                {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={st.period === p ? colors.onTertiaryContainer : colors.onSurface} radius={0} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={[typescale.labelLarge, {color: st.period === p ? colors.onTertiaryContainer : colors.onSurfaceVariant}]}>{p === 'AM' ? L.am : L.pm}</Text>
                </>)}
              </Pressable>
            ))}
          </View>
        )}
      </View>
      {entry === 'dial' ? (
        <View style={[styles.dial, {backgroundColor: colors.surfaceContainerHighest}]} onLayout={(e) => setDialWidth(e.nativeEvent.layout.width)} accessibilityRole={'group' as Role as AccessibilityRole /* see the card's role above */} accessibilityLabel={unit === 'hour' ? L.hour : L.minute}>
          <Pressable focusable={false} onPress={(e) => pressDialAt(dialPressPoint(e.nativeEvent, e.currentTarget, dialWidth, twoRings ? OUTER_24 : OUTER_12))} style={styles.surface}
            {...webProps({'aria-hidden': true, tabIndex: -1, dataSet: {mdDialSurface: ''}})}><View /></Pressable>
          {ring.map((v, i) => {
            const a = ((i % 12) * 30 - 90) * Math.PI / 180;
            const inner = twoRings && i >= 12;
            const radius = (inner ? INNER_24 : twoRings ? OUTER_24 : OUTER_12) * 100;
            const on = v === activeValue;
            const pressedNow = v === exactValue;
            return (
              <Pressable key={v} onPress={() => set(unit === 'hour' ? {hour: v} : {minute: v})}
                accessibilityRole="button" accessibilityState={{selected: pressedNow}} {...webProps({...webAria({pressed: pressedNow}), dataSet: {mdDialTick: '', ...(on ? {mdDialMark: ''} : {})}})} accessibilityLabel={L.dialNumber(unit === 'hour' ? L.hour : L.minute, pad(v))}
                style={[styles.tick, inner ? styles.innerTick : null, {borderRadius: shape.largeIncreased, left: `${50 + Math.cos(a) * radius}%`, top: `${50 + Math.sin(a) * radius}%`, backgroundColor: on ? colors.primary : 'transparent'}]}>
                {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={on ? colors.onPrimary : colors.onSurface} radius={shape.largeIncreased} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={{fontSize: inner ? 14 : 16, color: on ? colors.onPrimary : colors.onSurface}}>{pad(v)}</Text>
                </>)}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <Pressable onPress={() => setEntry(entry === 'dial' ? 'input' : 'dial')} accessibilityRole="button"
          accessibilityLabel={entry === 'dial' ? L.toKeyboard : L.toDial} style={{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}}>
          {({pressed, hovered, focused}: PressState) => (<>
            <StateLayer color={colors.onSurfaceVariant} radius={24} pressed={pressed} hovered={hovered} focused={focused} />
            <Icon name={entry === 'dial' ? 'keyboard' : 'schedule'} size={24} color={colors.onSurfaceVariant} />
          </>)}
        </Pressable>
        <View style={{flex: 1}} />
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={actionSlop} style={{height: 40, minWidth: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center'}}>
          {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={actionSlop} />
            <StateLayer color={colors.primary} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Text style={[typescale.labelLarge, {color: colors.primary}]}>{L.cancel}</Text>
          </>)}
        </Pressable>
        <Pressable onPress={() => onConfirm?.(st)} accessibilityRole="button" hitSlop={actionSlop} style={{height: 40, minWidth: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center'}}>
          {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={actionSlop} />
            <StateLayer color={colors.primary} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Text style={[typescale.labelLarge, {color: colors.primary}]}>{L.confirm}</Text>
          </>)}
        </Pressable>
      </View>
    </View>
  );
}
