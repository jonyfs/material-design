import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, TextInput, StyleSheet, Platform} from '../../rn';
import {inputFocusReset} from '../core/focusReset.js';
import {dialTickAt} from './dialHit.js';
import {normalizeTime, nearestMinuteTick, DEFAULT_HOUR, DEFAULT_MINUTE} from './timeValue';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {shape as shapeTokens} from '../../theme/tokens.js';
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
  const {colors, typescale} = useTheme();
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
        style={[{width: '100%', height: 72, textAlign: 'center', fontSize: 45, lineHeight: 52, borderRadius: shapeTokens.small, fontVariant: ['tabular-nums'],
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
export interface TimePickerProps {
  hour?: number;
  minute?: number;
  period?: 'AM' | 'PM';
  mode?: 'dial' | 'input';
  /**
   * Called when the user changes the time (a dial number, a typed unit, AM/PM). It is NOT called when the picker
   * normalizes a prop (hour 13 shows as 12, NaN as the default), so a controlled parent can still hold the raw value
   * it passed. Read the time from `onConfirm`, which always receives the normalized value the picker shows.
   */
  onChange?: (value: {hour: number; minute: number; period: string}) => void;
  /** The Cancel and OK actions. They rendered with no handler, so neither did anything. */
  onCancel?: () => void;
  /** The source of truth for the chosen time: the normalized value shown when OK is pressed (hour 1-12, minute 0-59, AM or PM). */
  onConfirm?: (value: {hour: number; minute: number; period: string}) => void;
  style?: object;
}

const styles = StyleSheet.create({
  card: {width: '100%', maxWidth: 328, padding: 24, borderRadius: shapeTokens.extraLarge, gap: 20},
  readout: {flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch'},
  unit: {flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, maxWidth: 96, height: 80, borderRadius: shapeTokens.small, alignItems: 'center', justifyContent: 'center'},
  colon: {fontSize: 56, lineHeight: 64, flexShrink: 0},
  period: {flexShrink: 0, borderRadius: shapeTokens.small, overflow: 'hidden', borderWidth: 1},
  periodBtn: {width: 52, height: 48, alignItems: 'center', justifyContent: 'center'},
  /* Width follows the card (up to 256) and the ticks are placed in percent, so the dial never forces a sideways scroll on a narrow screen. */
  dial: {width: '100%', maxWidth: 256, aspectRatio: 1, borderRadius: 128, alignSelf: 'center'},
  surface: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  tick: {position: 'absolute', width: 40, height: 40, borderRadius: shapeTokens.largeIncreased, alignItems: 'center', justifyContent: 'center'},
});

export function TimePicker({hour = DEFAULT_HOUR, minute = DEFAULT_MINUTE, period = 'AM', mode = 'dial', onChange, onCancel, onConfirm, style}: TimePickerProps) {
  const {colors, typescale} = useTheme();
  const [unit, setUnit] = React.useState('hour');
  const [entry, setEntry] = React.useState(mode);
  /* Cancel and OK are 40dp text buttons, at least 48dp wide: reach 48dp tall with 4dp above and below, never sideways
     into each other. hitSlop does it on device; TouchTarget on the web, where hitSlop is ignored. */
  const actionSlop = useSlop(48, 40, {x: 0, y: 4});
  /* Props are normalized (timeValue.ts): hour 1-12, minute 0-59, period AM or PM; NaN falls back to the default.
     Not through `set`, so normalizing never fires onChange on its own. */
  const [st, setSt] = React.useState<{hour: number; minute: number; period: string}>(() => normalizeTime({hour, minute, period}));
  /* Seeded once, then it ignored new props; a parent that reset the time saw no change. */
  React.useEffect(() => { setSt(normalizeTime({hour, minute, period})); }, [hour, minute, period]);
  const set = (patch: Partial<typeof st>) => { const n = {...st, ...patch}; setSt(n); onChange?.(n); };

  const ring = unit === 'hour'
    ? Array.from({length: 12}, (_, i) => i + 1)
    : Array.from({length: 12}, (_, i) => i * 5);
  /* A minute between ticks (32) keeps its value; the dial highlights the nearest tick (30) so one number is always
     marked. Only a tick equal to the value reports pressed: "Minute 30, pressed" at 32 would be the wrong state. */
  const exactValue = unit === 'hour' ? st.hour : st.minute;
  const activeValue = unit === 'hour' ? st.hour : nearestMinuteTick(st.minute);
  /* One touch surface for the whole dial: a press that misses a number's own box goes to the nearest number. Each
     number keeps its 40dp box; no number reaches into a neighbour, so nothing is stolen. Measured on the dial's own width. */
  const [dialWidth, setDialWidth] = React.useState(0);
  const pressDialAt = (x: number, y: number) => {
    const i = dialTickAt(dialWidth, x, y);
    if (i < 0) return; // the centre and the area outside the ring band answer no number
    set(unit === 'hour' ? {hour: i + 1} : {minute: i * 5});
  };

  const unitChip = (u: string, val: number, label: string) => (
    <Pressable onPress={() => setUnit(u)} accessibilityRole="button" accessibilityState={{selected: unit === u}} {...webProps(webAria({pressed: unit === u}))}
      accessibilityLabel={label + ', currently ' + pad(val)}
      style={[styles.unit, {backgroundColor: unit === u ? colors.primaryContainer : colors.surfaceContainerHighest}]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={unit === u ? colors.onPrimaryContainer : colors.onSurface} radius={shapeTokens.small} pressed={pressed} hovered={hovered} focused={focused} />
        <Text style={{fontSize: 40, lineHeight: 48, color: unit === u ? colors.onPrimaryContainer : colors.onSurface}}>{pad(val)}</Text>
      </>)}
    </Pressable>
  );

  /* `role="none"` with a label is a contradiction: presentation removes the element from the tree, so
     the accessible name is discarded and the control ends up with no name at all. `group` is a real
     role that takes one. */
  return (
    <View style={[styles.card, {backgroundColor: colors.surfaceContainerHigh}, style]}
      /* Cast through `Role`: 'group' is in RN's `Role` union and react-native-web renders it, but not
         in the `AccessibilityRole` union this prop is typed with. The value is unchanged. */
      accessibilityRole={'group' as Role as AccessibilityRole} accessibilityLabel="Choose a time">
      <View style={styles.readout}>
        {entry === 'dial' ? (
          <>
            {unitChip('hour', st.hour, 'Select hour')}
            <Text style={[styles.colon, {color: colors.onSurface}]}>:</Text>
            {unitChip('minute', st.minute, 'Select minute')}
          </>
        ) : (
          <>
            {/* min 0 so a typed 00 reaches normalizeTime, which reads it as 12, like the `hour` prop. */}
            <UnitInput value={st.hour} min={0} max={12} label="Hour" onCommit={(n) => set({hour: normalizeTime({hour: n}).hour})} />
            <Text style={[styles.colon, {color: colors.onSurface, marginBottom: 22}]}>:</Text>
            <UnitInput value={st.minute} min={0} max={59} label="Minute" onCommit={(n) => set({minute: n})} />
          </>
        )}
        <View style={[styles.period, {borderColor: colors.outline}]}>
          {['AM', 'PM'].map((p) => (
            <Pressable key={p} onPress={() => set({period: p})} accessibilityRole="button" accessibilityState={{selected: st.period === p}} {...webProps(webAria({pressed: st.period === p}))}
              style={[styles.periodBtn, st.period === p ? {backgroundColor: colors.tertiaryContainer} : null]}>
              {({pressed, hovered, focused}: PressState) => (<>
                <StateLayer color={st.period === p ? colors.onTertiaryContainer : colors.onSurface} radius={0} pressed={pressed} hovered={hovered} focused={focused} />
                <Text style={[typescale.labelLarge, {color: st.period === p ? colors.onTertiaryContainer : colors.onSurfaceVariant}]}>{p}</Text>
              </>)}
            </Pressable>
          ))}
        </View>
      </View>
      {entry === 'dial' ? (
        <View style={[styles.dial, {backgroundColor: colors.surfaceContainerHighest}]} onLayout={(e) => setDialWidth(e.nativeEvent.layout.width)} accessibilityRole={'group' as Role as AccessibilityRole /* see the card's role above */} accessibilityLabel={unit === 'hour' ? 'Hour' : 'Minute'}>
          <Pressable focusable={false} onPress={(e) => pressDialAt(e.nativeEvent.locationX, e.nativeEvent.locationY)} style={styles.surface}
            {...webProps({'aria-hidden': true, tabIndex: -1, dataSet: {mdDialSurface: ''}})}><View /></Pressable>
          {ring.map((v, i) => {
            const a = (i * 30 - 90) * Math.PI / 180;
            const on = v === activeValue;
            const pressedNow = v === exactValue;
            return (
              <Pressable key={v} onPress={() => set(unit === 'hour' ? {hour: v} : {minute: v})}
                accessibilityRole="button" accessibilityState={{selected: pressedNow}} {...webProps({...webAria({pressed: pressedNow}), dataSet: {mdDialTick: '', ...(on ? {mdDialMark: ''} : {})}})} accessibilityLabel={(unit === 'hour' ? 'Hour ' : 'Minute ') + pad(v)}
                style={[styles.tick, {left: `${50 + Math.cos(a) * 39.0625}%`, top: `${50 + Math.sin(a) * 39.0625}%`, marginLeft: -20, marginTop: -20, backgroundColor: on ? colors.primary : 'transparent'}]}>
                {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={on ? colors.onPrimary : colors.onSurface} radius={shapeTokens.largeIncreased} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={{fontSize: 16, color: on ? colors.onPrimary : colors.onSurface}}>{pad(v)}</Text>
                </>)}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <Pressable onPress={() => setEntry(entry === 'dial' ? 'input' : 'dial')} accessibilityRole="button"
          accessibilityLabel={entry === 'dial' ? 'Switch to keyboard entry' : 'Switch to dial'} style={{width: 48, height: 48, alignItems: 'center', justifyContent: 'center'}}>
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
            <Text style={[typescale.labelLarge, {color: colors.primary}]}>Cancel</Text>
          </>)}
        </Pressable>
        <Pressable onPress={() => onConfirm?.(st)} accessibilityRole="button" hitSlop={actionSlop} style={{height: 40, minWidth: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center'}}>
          {({pressed, hovered, focused}: PressState) => (<>
            <TouchTarget slop={actionSlop} />
            <StateLayer color={colors.primary} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Text style={[typescale.labelLarge, {color: colors.primary}]}>OK</Text>
          </>)}
        </Pressable>
      </View>
    </View>
  );
}
