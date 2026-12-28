import React from 'react';
import {View, Text, Pressable, StyleSheet, Platform, useRovingFocus} from '../../rn';
import type {AccessibilityRole, Role} from '../../rn';
import type {RovingKeyEvent} from '../../a11y';
import {useTheme} from '../../theme/ThemeContext';
import {spaceKeyHandler} from './space-key.js';
import {outlineStyles} from '../outlineTone.js';
import {StateLayer} from '../StateLayer';
import {webProps} from '../../webStyle';
import {SoftPulse} from '../SoftPulse';
import type {PressState} from '../pressState';

/**
 * Choose a start time from what is actually free.
 *
 * Slots are grouped into Morning / Afternoon / Evening because that is how people decide ("after work"),
 * and a flat list of 24 times makes them scan for the 17:00 row. Groups with nothing free still render,
 * with a line saying so: an Evening heading that vanishes on a full day reads as "this shop closes at six".
 *
 * Taken slots are shown disabled, not removed. Removing them makes the gaps invisible, and a client
 * looking for 15:00 cannot tell "taken" from "not offered".
 *
 * Every slot is a 48dp target in a wrapping grid; never a dropdown. Times are formatted with
 * `Intl.DateTimeFormat` in `timeZone` — the SHOP's zone, not the device's, which is the bug every booking
 * app ships once: a client travelling sees the shop's slots shifted by their own offset.
 *
 * The parts of the day share ONE selection, so the picker is one radiogroup and each part is a labelled group inside it,
 * not three radiogroups: those would be three Tab stops, two of them announcing that nothing is chosen. Following the
 * ARIA radio pattern, Tab enters on the chosen time (or the first free one), arrows move through every free time in
 * reading order, across the headings, and select it, and Tab leaves. With `selectionMode="manual"` the arrows only move
 * focus and Space, Enter or a press selects, for a choice that costs something (it reserves the time on a server).
 *
 * With `onPressTaken` a taken time is a button, not a disabled radio: it can be reached and pressed ("tell me if it opens
 * up") but is never chosen, and a full part of the day shows its times under the "Nothing free" line.
 *
 * `renderFooter` draws under a part of the day, still inside the one group. A part with no slots at all is not drawn, so it
 * has no footer.
 */
export interface TimeSlot {
  start: string;
  available?: boolean;
  /** The choice is on its way to the server: a pulsing bar, announced as pending and busy, and pressing it does nothing. It wins over `available: false`. */
  pending?: boolean;
}
export type DayPart = 'morning' | 'afternoon' | 'evening';
export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  /** ISO datetime of the chosen slot. */
  selected?: string;
  onSelect?: (start: string) => void;
  /** IANA zone of the shop, e.g. "America/Sao_Paulo". */
  timeZone?: string;
  locale?: string;
  /** Drawn under that part of the day, after its times and outside the radio group's items. Return `null` for none. */
  renderFooter?: (part: DayPart) => React.ReactNode;
  /** When set, a taken time can be focused and pressed. */
  onPressTaken?: (start: string) => void;
  /** `follow` (default): arrows move and select. `manual`: arrows move focus; Space, Enter or a press selects. */
  selectionMode?: 'follow' | 'manual';
  /** `group` names the whole picker ("Start time"); `morning`, `afternoon` and `evening` are the headings and `none` the line for a full part of the day. `taken` and `pending` are added to the name of such a time, and `takenAction` says what pressing a taken one does, with `onPressTaken`. */
  labels?: {group?: string; morning?: string; afternoon?: string; evening?: string; none?: string; taken?: string; takenAction?: string; pending?: string};
  style?: object;
}

const LABELS = {group: 'Start time', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', none: 'Nothing free', taken: 'taken', takenAction: 'notify me', pending: 'pending'};

export function TimeSlotPicker({slots = [], selected, onSelect, timeZone, locale, renderFooter, onPressTaken, selectionMode = 'follow', labels = {}, style}: TimeSlotPickerProps) {
  const {colors, typescale, shape, state} = useTheme();
  const fmt = React.useMemo(() => new Intl.DateTimeFormat(locale, {hour: '2-digit', minute: '2-digit', timeZone}), [locale, timeZone]);
  const hourOf = React.useMemo(() => new Intl.DateTimeFormat('en-GB', {hour: 'numeric', hourCycle: 'h23', timeZone}), [timeZone]);
  /* A label passed as `undefined` keeps the default instead of being read out as "undefined". */
  const L: Record<string, string> = {...LABELS};
  for (const [k, v] of Object.entries(labels)) if (v != null) L[k] = v;
  const groups: Record<DayPart, TimeSlot[]> = {morning: [], afternoon: [], evening: []};
  for (const s of slots) {
    const h = Number(hourOf.format(new Date(s.start)));
    (h < 12 ? groups.morning : h < 18 ? groups.afternoon : groups.evening).push(s);
  }
  /* A pending time is this user's own request: it is not taken, even if the server already reports it unavailable. */
  const isFree = (s: TimeSlot) => s.available !== false || !!s.pending;
  /* Every drawn time in reading order. A part of the day with nothing free draws a line of text instead of its times,
     unless they can be pressed. */
  const shows = (list: TimeSlot[]) => list.some((s) => !!onPressTaken || isFree(s));
  const drawn = Object.values(groups).filter(shows).flat();
  const reachable = (s?: TimeSlot) => !!s && (isFree(s) || !!onPressTaken);
  const chosen = drawn.findIndex((s) => s.start === selected && isFree(s));
  const roving = useRovingFocus(drawn.length, {
    active: chosen >= 0 ? chosen : Math.max(0, drawn.findIndex(isFree)),
    orientation: 'both', isDisabled: (i) => !reachable(drawn[i]),
    onMove: (i) => { const s = drawn[i]; if (selectionMode === 'follow' && s && isFree(s)) choose(s); },
  });
  /* A pending time is already on its way, chosen or not: asking again could reserve it twice. */
  function choose(s: TimeSlot) {
    if (!s.pending) onSelect?.(s.start);
  }
  /* A time that turns taken (or free) under `onPressTaken` changes role, which on the web replaces its element. The one
     that had focus takes it back. */
  const focused = React.useRef<{start: string; node: unknown} | null>(null);
  /* A time that left the list sends no blur; forget it, or its return would pull the focus back. */
  React.useLayoutEffect(() => {
    if (focused.current && !drawn.some((s) => s.start === focused.current!.start)) focused.current = null;
  });
  /* With every time taken and pressable there is no radio to group. */
  const radios = drawn.some((s) => isFree(s) || !onPressTaken);
  const root = drawn.length ? {accessibilityRole: (radios ? 'radiogroup' : 'group') as Role as AccessibilityRole, accessibilityLabel: L.group} : null;
  return (
    <View {...root} style={[styles.root, style]}>
      {(Object.keys(groups) as DayPart[]).map((k) => { const list = groups[k]; return list.length ? (
        <View key={k} style={styles.group}>
          <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurfaceVariant}]}>{L[k]}</Text>
          {list.some(isFree) ? null : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{L.none}</Text>}
          {shows(list) ? (
            /* 'group' is in RN's `Role` union, not `AccessibilityRole`, hence the cast, as in ServiceSelect. */
            <View accessibilityRole={'group' as Role as AccessibilityRole} accessibilityLabel={L[k]} style={styles.grid}>
              {list.map((s) => {
                const free = isFree(s), live = reachable(s), pending = !!s.pending;
                /* A taken time that can be pressed is a button, and never the chosen one. */
                const action = !free && live;
                const on = !action && s.start === selected;
                /* A taken slot nobody can press is disabled with the M3 tones, not a faded root (#210): the outline is on-surface at
                   12% on a sibling layer (as an outlined Button) and the struck-through time on-surface at 38%. */
                const outline = outlineStyles({disabled: !live, border: on ? colors.primary : colors.outline, radius: shape.small,
                  onSurface: colors.onSurface, disabledContainer: state.disabledContainer});
                const rv = roving(drawn.indexOf(s));
                const press = () => {
                  if (action) onPressTaken!(s.start);
                  else choose(s);
                };
                const color = action ? colors.onSurfaceVariant : on && free ? colors.onPrimary : colors.onSurface;
                return (
                  <Pressable
                    key={s.start}
                    disabled={live ? undefined : true}
                    onPress={press}
                    {...({ref: (node: any) => {
                        rv.ref(node);
                        /* Web only, and only when the focus was dropped with the old element. */
                        if (Platform.OS === 'web' && node && focused.current?.start === s.start && focused.current.node !== node
                          && (!document.activeElement || document.activeElement === document.body)) node.focus?.();
                      },
                      tabIndex: live ? rv.tabIndex : -1,
                      /* A disabled time never takes the roving index: a pointer focus on it would leave the group with no tab stop. */
                      onFocus: live ? (e: any) => { if (onPressTaken) focused.current = {start: s.start, node: e?.target}; rv.onFocus(); } : undefined,
                      onBlur: (e: any) => { focused.current = null; rv.onBlur(e); },
                      onKeyDown: (e: RovingKeyEvent) => {
                        /* react-native-web already presses a button on Space. A time that turned taken while focused
                           takes only the arrows, to leave it. */
                        if (live && !action) spaceKeyHandler(press)(e);
                        rv.onKeyDown(e);
                      }} as object)}
                    accessibilityRole={action ? 'button' : 'radio'}
                    role={action ? 'button' : 'radio'}
                    aria-checked={action ? undefined : on}
                    /* Pending: disabled to assistive tech, since pressing does nothing, and still focusable. Pressable
                       overwrites `aria-disabled` with `disabled` on the web and `accessibilityState.disabled` with it on
                       device, hence `accessibilityDisabled` and leaving `disabled` unset while live. */
                    aria-disabled={!live || pending || undefined}
                    {...webProps({accessibilityDisabled: pending || undefined})}
                    aria-busy={pending || undefined}
                    accessibilityState={{...(action ? null : {checked: on, disabled: !free || pending}), ...(pending ? {busy: true} : null)}}
                    accessibilityLabel={[fmt.format(new Date(s.start)), free ? null : L.taken, action ? L.takenAction : null, pending ? L.pending : null].filter(Boolean).join(', ')}
                    style={[styles.slot, {borderRadius: shape.small, backgroundColor: on && free ? colors.primary : 'transparent'}, outline.root]}>
                    {({pressed, hovered, focused: ringed}: PressState) => (<>
                    {outline.layer ? <View pointerEvents="none" style={outline.layer} /> : null}
                    {live ? <StateLayer color={on ? colors.onPrimary : colors.onSurface} radius={shape.small} pressed={pressed && !pending} hovered={hovered} focused={ringed} /> : null}
                    <Text style={[typescale.labelLarge, {color, textDecorationLine: free ? 'none' : 'line-through', fontVariant: ['tabular-nums']},
                      live ? null : {opacity: state.disabledContent}]}>
                      {fmt.format(new Date(s.start))}
                    </Text>
                    {pending ? (
                      /* Laid over the slot, so nothing moves; the name and `aria-busy` are what gets spoken. */
                      <View testID="pending" pointerEvents="none" aria-hidden style={styles.pending}>
                        <SoftPulse on style={[styles.bar, {backgroundColor: on && free ? colors.onPrimary : colors.primary}]} />
                      </View>
                    ) : null}
                    </>)}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {renderFooter?.(k)}
        </View>
      ) : null; })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {gap: 20},
  group: {gap: 10},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  slot: {minWidth: 76, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center'},
  pending: {position: 'absolute', start: 8, end: 8, bottom: 4},
  bar: {height: 3, borderRadius: 2},
});
