import React from 'react';
import {inputCaret} from '../core/focusReset.js';
import {View, Text, TextInput, Pressable, ScrollView, StyleSheet, useModalFocus, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useDismissOnBack} from '../useDismissOnBack';
import {useAnnounce} from './useAnnounce';

/**
 * ⌘K — jump to any screen or run any command by typing.
 *
 * For desktop and tablet apps with more destinations than a navigation rail can hold: admin areas,
 * dashboards, the owner side of a booking SaaS. On a phone, a `SearchBar` that opens a results view is
 * the same idea in the right shape.
 *
 * Commands come grouped ("Go to", "Create", "Settings"); typing flattens them into one ranked list,
 * because group headings help browsing and get in the way of finding. ↑/↓ move, Enter runs, Escape
 * closes. Focus stays in the input — the active row is tracked with `aria-activedescendant`, same
 * combobox contract as `Autocomplete` — and the shortcut hint renders beside each command so the
 * palette teaches the keyboard instead of replacing it.
 */
export interface Command { id: string; label: string; group?: string; icon?: string; shortcut?: string; keywords?: string; run?: () => void; }
export interface CommandPaletteProps {
  open: boolean;
  onClose?: () => void;
  commands: Command[];
  /** The words the palette says. An app passes its own translations. Wins over the single props below. */
  labels?: Partial<CommandPaletteLabels>;
  /** @deprecated Use `labels.placeholder`. */
  placeholder?: string;
  /** @deprecated Use `labels.empty`. */
  emptyText?: string;
  /** @deprecated Use `labels.close`. */
  closeLabel?: string;
  /** @deprecated Use `labels.dialog`. */
  label?: string;
  /** @deprecated Use `labels.escapeHint`. */
  escapeHint?: string;
  /** @deprecated Use `labels.results`. */
  resultsText?: (count: number) => string;
  style?: object;
}

export interface CommandPaletteLabels {
  /** Placeholder of the search field. */
  placeholder: string;
  /** Shown, and announced, when no command matches. */
  empty: string;
  /** Accessible name of the backdrop button that closes the palette. */
  close: string;
  /** Accessible name of the palette dialog. */
  dialog: string;
  /** Visible hint for the key that closes the palette. Hidden from assistive tech: the dialog closes on Escape anyway. */
  escapeHint: string;
  /** Announced (politely) for the number of matching commands once typing pauses. */
  results: (count: number) => string;
}

const DEFAULT_LABELS: CommandPaletteLabels = {
  placeholder: 'Search commands',
  empty: 'No matching commands',
  close: 'Close command palette',
  dialog: 'Command palette',
  escapeHint: 'Esc',
  results: (n) => (n === 1 ? '1 command' : n + ' commands'),
};
/* The live region waits this long after the last keystroke, so a screen reader hears one count per pause in typing. */
const ANNOUNCE_DELAY = 300;
const srOnly = {position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden'} as const;
const fold = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let uid = 0;

export function CommandPalette({open, onClose, commands = [], labels, placeholder, emptyText, closeLabel, label, escapeHint, resultsText, style}: CommandPaletteProps) {
  const {colors, typescale, shape, elevation} = useTheme();
  /* `labels` first, then the deprecated single props, then the defaults. */
  const L: CommandPaletteLabels = {
    placeholder: labels?.placeholder ?? placeholder ?? DEFAULT_LABELS.placeholder,
    empty: labels?.empty ?? emptyText ?? DEFAULT_LABELS.empty,
    close: labels?.close ?? closeLabel ?? DEFAULT_LABELS.close,
    dialog: labels?.dialog ?? label ?? DEFAULT_LABELS.dialog,
    escapeHint: labels?.escapeHint ?? escapeHint ?? DEFAULT_LABELS.escapeHint,
    results: labels?.results ?? resultsText ?? DEFAULT_LABELS.results,
  };
  const [q, setQ] = React.useState('');
  const [hi, setHi] = React.useState(0);
  /* The active row shows the keyboard focus layer and ring only while the arrows (or typing) drive it, not when the pointer moved it. */
  const [byKey, setByKey] = React.useState(true);
  const id = React.useMemo(() => 'cmd' + ++uid, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- each opening resets the scroll position ref along with this state, and a ref cannot be written while rendering
  React.useEffect(() => { if (open) { scrollY.current = 0; setQ(''); setHi(0); setByKey(true); } }, [open]);
  /* Focus goes to the field on open and back to whatever had it (the trigger) on close, however it closes. */
  const panelRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const rowRefs = React.useRef<Record<string, {measure: (cb: (x: number, y: number, w: number, h: number, px: number, py: number) => void) => void} | null>>({});
  const scrollY = React.useRef(0);
  const inputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  useModalFocus(open, {ref: panelRef, initialFocusRef: inputRef, onDismiss: onClose});
  useDismissOnBack(open, onClose);
  const f = fold(q.trim());
  const list = f ? commands.filter((c) => fold(c.label + ' ' + (c.keywords || '')).includes(f)) : commands;
  /* The live region's text follows the query only once typing pauses; cleared at once when the query is. */
  const status = f ? (list.length ? L.results(list.length) : L.empty) : '';
  const [said, setSaid] = React.useState('');
  /* Emptied while rendering, so a count for an earlier query is never the first thing said about the next one. */
  if (said && (!open || !status)) setSaid('');
  React.useEffect(() => {
    if (!open || !status) return undefined;
    const t = setTimeout(() => setSaid(status), ANNOUNCE_DELAY);
    return () => clearTimeout(t);
  }, [status, open]);
  useAnnounce(said);
  // Keyboard moves scroll only as far as needed to show the active row. Positions are measured at the moment of the
  // move (not cached), so a row that moves without changing size is still found on web. Pointer moves do not scroll.
  React.useEffect(() => {
    if (!byKey) return;
    const row = rowRefs.current[list[hi]?.id ?? ''];
    const view = scroller.current as unknown as {measure: (cb: (x: number, y: number, w: number, h: number, px: number, py: number) => void) => void} | null;
    if (!row || !view) return;
    view.measure((_x, _y, _w, viewH, _px, viewPy) => {
      row.measure((_rx, _ry, _rw, rowH, _rpx, rowPy) => {
        const top = scrollY.current + (rowPy - viewPy) - 8;
        const bottom = scrollY.current + (rowPy - viewPy) + rowH + 8;
        if (rowPy - viewPy < 0) scroller.current?.scrollTo({y: Math.max(0, top), animated: false});
        else if (rowPy - viewPy + rowH > viewH) scroller.current?.scrollTo({y: Math.max(0, bottom - viewH), animated: false});
      });
    });
  }, [hi, byKey]);
  if (!open) return null;
  const runAt = (i: number) => { const c = list[i]; if (c) { onClose?.(); c.run?.(); } };
  const onKey = (e: {nativeEvent: {key: string}; preventDefault?: () => void}) => {
    const k = e.nativeEvent.key;
    if (k === 'ArrowDown') { e.preventDefault?.(); setByKey(true); setHi((h) => Math.min(list.length - 1, h + 1)); }
    else if (k === 'ArrowUp') { e.preventDefault?.(); setByKey(true); setHi((h) => Math.max(0, h - 1)); }
    else if (k === 'Enter') {
      /* Cancel the key's default action: runAt closes the palette and useModalFocus hands focus back to the trigger inside this
         keydown, so without it the browser delivers the same Enter to the trigger and its onPress opens an empty palette again. */
      e.preventDefault?.();
      runAt(hi);
    }
    else if (k === 'Escape') onClose?.();
  };
  let last: string | null | undefined = null;
  return (
    <View style={styles.scrim}>
      {/* The scrim token at the M3 32% scrim opacity, as Dialog does; the panel stays opaque. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: 0.32}]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={L.close} tabIndex={-1} />
      <View ref={panelRef} accessibilityRole="dialog" aria-modal aria-label={L.dialog}
        style={[styles.panel, {backgroundColor: colors.surfaceContainerHigh, borderRadius: shape.extraLarge}, elevation.level3, style]}>
        <View style={[styles.head, {borderBottomColor: colors.outlineVariant}]}>
          <Icon name="search" size={22} color={colors.onSurfaceVariant} />
          {/* No ring: the palette is modal, this is its only field and it is focused on open; the
              header's divider and the caret mark it. A 3dp ring inside the header doubled the frame. */}
          <TextInput ref={inputRef} focusRing={false} cursorColor={colors.primary} returnKeyType="go" value={q} onChangeText={(t) => { setQ(t); setHi(0); setByKey(true); }} onKeyPress={onKey}
            placeholder={L.placeholder} placeholderTextColor={colors.onSurfaceVariant}
            role="combobox" aria-expanded aria-controls={id} aria-activedescendant={list[hi] ? id + '-' + hi : undefined}
            style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}, inputCaret(Platform.OS === 'web', colors.primary)]} />
          <Text aria-hidden accessibilityElementsHidden importantForAccessibility="no" style={[typescale.labelSmall, styles.kbd, {color: colors.onSurfaceVariant, borderColor: colors.outlineVariant}]}>{L.escapeHint}</Text>
        </View>
        <ScrollView ref={scroller} onScroll={(e: {nativeEvent: {contentOffset: {y: number}}}) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} nativeID={id} {...webProps({role: list.length ? 'listbox' : undefined})} style={{maxHeight: 360}} contentContainerStyle={{padding: 8}}>
          {list.length ? list.map((c, i) => {
            const head = !f && c.group && c.group !== last ? c.group : null;
            last = c.group;
            const on = i === hi;
            return (
              <React.Fragment key={c.id}>
                {head ? <Text style={[typescale.labelMedium, styles.group, {color: colors.onSurfaceVariant}]}>{head}</Text> : null}
                <Pressable nativeID={id + '-' + i} ref={(r: {measure: (cb: (x: number, y: number, w: number, h: number, px: number, py: number) => void) => void} | null) => { rowRefs.current[c.id] = r; }} role="option" aria-selected={on} onPress={() => runAt(i)} onHoverIn={() => { setByKey(false); setHi(i); }}
                  style={[styles.row, {borderRadius: shape.medium}, on ? {backgroundColor: colors.secondaryContainer} : null]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={Platform.OS === 'web' ? on && byKey : focused} />
                  {c.icon ? <Icon name={c.icon} size={20} color={on ? colors.onSecondaryContainer : colors.onSurfaceVariant} /> : null}
                  <Text style={[typescale.bodyLarge, {flex: 1, minWidth: 0, color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{c.label}</Text>
                  {c.shortcut ? <Text style={[typescale.labelSmall, styles.kbd, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant, borderColor: colors.outlineVariant}]}>{c.shortcut}</Text> : null}
                  </>)}
                </Pressable>
              </React.Fragment>
            );
          }) : <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, padding: 16}]}>{L.empty}</Text>}
        </ScrollView>
        {/* One polite region, mounted with the panel: the count while a query is typed, the empty text when nothing
            matches. A region mounted together with its text (the empty state used to be one) is often not announced.
            iOS has no live regions, so useAnnounce speaks the same text there. */}
        <Text accessibilityLiveRegion="polite" style={srOnly}>{said}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, alignItems: 'center', paddingTop: '12%', zIndex: 50},
  panel: {width: '92%', maxWidth: 560, overflow: 'hidden'},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56, borderBottomWidth: 1},
  input: {flex: 1, paddingVertical: 12},
  kbd: {flexShrink: 0, borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, fontVariant: ['tabular-nums']},
  group: {paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 6, minHeight: 48},
});
