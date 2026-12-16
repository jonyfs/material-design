import React from 'react';
import {View, Text, TextInput, Pressable, ScrollView, StyleSheet, useModalFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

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
  placeholder?: string;
  emptyText?: string;
  /** Accessible name of the backdrop button that closes the palette. */
  closeLabel?: string;
  style?: object;
}

const fold = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let uid = 0;

export function CommandPalette({open, onClose, commands = [], placeholder = 'Search commands', emptyText = 'No matching commands', closeLabel = 'Close command palette', style}: CommandPaletteProps) {
  const {colors, typescale, shape, elevation} = useTheme();
  const [q, setQ] = React.useState('');
  const [hi, setHi] = React.useState(0);
  /* The active row shows the keyboard focus layer and ring only while the arrows (or typing) drive it, not when the pointer moved it. */
  const [byKey, setByKey] = React.useState(true);
  const id = React.useMemo(() => 'cmd' + ++uid, []);
  React.useEffect(() => { if (open) { rowY.current = {}; setQ(''); setHi(0); setByKey(true); } }, [open]);
  /* Focus goes to the field on open and back to whatever had it (the trigger) on close, however it closes. */
  const panelRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const rowY = React.useRef<Record<number, number>>({});
  // Keyboard moves scroll the active row into view; pointer moves do not, so the hovered row does not jump.
  React.useEffect(() => {
    if (!byKey) return;
    const y = rowY.current[hi];
    if (y !== undefined) scroller.current?.scrollTo({y: Math.max(0, y - 8), animated: false});
  }, [hi, byKey]);
  const inputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  useModalFocus(open, {ref: panelRef, initialFocusRef: inputRef, onDismiss: onClose});
  if (!open) return null;
  const f = fold(q.trim());
  const list = f ? commands.filter((c) => fold(c.label + ' ' + (c.keywords || '')).includes(f)) : commands;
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
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} tabIndex={-1} />
      <View ref={panelRef} accessibilityRole="dialog" aria-modal aria-label="Command palette"
        style={[styles.panel, {backgroundColor: colors.surfaceContainerHigh, borderRadius: shape.extraLarge}, elevation.level3, style]}>
        <View style={[styles.head, {borderBottomColor: colors.outlineVariant}]}>
          <Icon name="search" size={22} color={colors.onSurfaceVariant} />
          {/* No ring: the palette is modal, this is its only field and it is focused on open; the
              header's divider and the caret mark it. A 3dp ring inside the header doubled the frame. */}
          <TextInput ref={inputRef} focusRing={false} cursorColor={colors.primary} returnKeyType="go" value={q} onChangeText={(t) => { rowY.current = {}; setQ(t); setHi(0); setByKey(true); }} onKeyPress={onKey}
            placeholder={placeholder} placeholderTextColor={colors.onSurfaceVariant}
            role="combobox" aria-expanded aria-controls={id} aria-activedescendant={list[hi] ? id + '-' + hi : undefined}
            style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}]} />
          <Text style={[typescale.labelSmall, styles.kbd, {color: colors.onSurfaceVariant, borderColor: colors.outlineVariant}]}>Esc</Text>
        </View>
        <ScrollView ref={scroller} nativeID={id} {...webProps({role: list.length ? 'listbox' : undefined})} style={{maxHeight: 360}} contentContainerStyle={{padding: 8}}>
          {list.length ? list.map((c, i) => {
            const head = !f && c.group && c.group !== last ? c.group : null;
            last = c.group;
            const on = i === hi;
            return (
              <React.Fragment key={c.id}>
                {head ? <Text style={[typescale.labelMedium, styles.group, {color: colors.onSurfaceVariant}]}>{head}</Text> : null}
                <Pressable nativeID={id + '-' + i} onLayout={(e: {nativeEvent: {layout: {y: number}}}) => { rowY.current[i] = e.nativeEvent.layout.y; }} role="option" aria-selected={on} onPress={() => runAt(i)} onHoverIn={() => { setByKey(false); setHi(i); }}
                  style={[styles.row, {borderRadius: shape.medium}, on ? {backgroundColor: colors.secondaryContainer} : null]}>
                  {({pressed, hovered}: PressState) => (<>
                  <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={on && byKey} />
                  {c.icon ? <Icon name={c.icon} size={20} color={on ? colors.onSecondaryContainer : colors.onSurfaceVariant} /> : null}
                  <Text style={[typescale.bodyLarge, {flex: 1, minWidth: 0, color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{c.label}</Text>
                  {c.shortcut ? <Text style={[typescale.labelSmall, styles.kbd, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant, borderColor: colors.outlineVariant}]}>{c.shortcut}</Text> : null}
                  </>)}
                </Pressable>
              </React.Fragment>
            );
          }) : <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, padding: 16}]}>{emptyText}</Text>}
        </ScrollView>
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
