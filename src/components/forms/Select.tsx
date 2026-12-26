import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, Platform, Animated, useModalFocus, useRovingFocus, useParentBackground} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {fieldTones, metrics} from './TextField';
import {webProps} from '../../webStyle';
import {selectName, typeaheadStep} from './selectA11y';
import {leavingProps} from './leavingList';
import {showRow} from './showRow';
import {optionKeys, selectedIndex, duplicateValues} from './selectKeys';
import {isDev} from '../../isDev.js';
import {useOverlayMotion} from '../useOverlayMotion';
import {useDismissOnBack} from '../useDismissOnBack';
import {useAnnounce} from '../navigation/useAnnounce';

/**
 * A menu-backed select — the field looks like a TextField, and tapping it opens a menu of options.
 *
 * The web build used a native `<select>` plus a styled trigger; RN has no `<select>`, so the menu is a
 * component. It is ABSOLUTELY positioned below the field, not in flow: an in-flow menu pushed every
 * control under it down the form on open and pulled them back up on close, so choosing a country made
 * the whole page jump — a menu is an overlay in every design system, M3 included. RN supports absolute
 * positioning and `zIndex` on both platforms, so no portal is needed for this; a Modal is only needed
 * to escape an `overflow: hidden` ancestor, which is a different problem and stays the caller's.
 *
 * The menu fades and drops from the field, and leaves the same way (`useOverlayMotion`, the short `hint` times). While
 * it leaves it is drawn only: no press, no focus, hidden from assistive technology. Android's hardware back closes an
 * open menu before the Dialog or sheet around it.
 */
export interface SelectOption { label: string; value: string; }
export interface SelectProps {
  label?: string;
  value?: string;
  options?: SelectOption[];
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  /** Shown when nothing is selected. */
  placeholder?: string;
  /** Colour behind the notched label; defaults to `surface`. */
  labelBackground?: string;
  style?: object;
}

const styles = StyleSheet.create({
  /* Corner radius (shape.extraSmall) and text sizes (typescale) come from the theme in the component. */
  field: {flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingStart: 16, paddingEnd: 12, gap: 16, position: 'relative'},
  stroke: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  supporting: {marginTop: 4, marginHorizontal: 16},
  /* `top: '100%'` puts it directly under the field; `left/right: 0` matches its width. zIndex keeps it
     over later siblings, which on Android also needs the elevation it already carries. */
  menu: {position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, paddingVertical: 8, overflow: 'hidden', zIndex: 20},
  /* 48dp is the touch-target floor; the row grows with the text (lineHeight) at a larger font scale. */
  item: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, paddingHorizontal: 16, paddingVertical: 12},
});

let selectUid = 0;
const IS_WEB = Platform.OS === 'web';

export function Select({
  label, value, options = [], supporting, error = false, errorText,
  disabled = false, onChange, placeholder = 'Select', labelBackground, style,
}: SelectProps) {
  const {colors, elevation, typescale, shape} = useTheme();
  const bodyLarge = metrics(typescale.bodyLarge);
  const bodySmall = metrics(typescale.bodySmall);
  const corner = {borderRadius: shape.extraSmall};
  const [open, setOpen] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const fieldBox = React.useRef<any>(null);
  const trigger = React.useRef<any>(null);
  /* A field that was disabled while focused may never get its blur. Enabled again, it is focused only if the node still
     holds the focus (web). */
  React.useEffect(() => {
    if (!disabled && !(IS_WEB && document.activeElement === trigger.current)) setFocused(false);
  }, [disabled]);
  const notchBg = useParentBackground(fieldBox, labelBackground == null, colors.surface);
  /* Same M3 state colours as TextField, disabled included (outline at on-surface 12%, text 38%) —
     replacing the whole-field 38% fade. */
  const tone = fieldTones(colors, {focused: open || focused, hovered: hovered && !open && !focused, error, disabled, outlined: true});
  const values = options.map((o) => o.value);
  /* One selected row even when two options share the value (selectKeys.ts). */
  const selIdx = selectedIndex(values, value);
  const selected = selIdx < 0 ? undefined : options[selIdx];
  const keys = optionKeys(values);
  /* Selection is by value, so the second option of a repeated value can never be the selected one (#267). Say so in
     development, once per set of repeated values. */
  const dups = isDev() ? duplicateValues(values).join('", "') : '';
  const warnedDups = React.useRef('');
  if (dups && warnedDups.current !== dups) {
    warnedDups.current = dups;
    console.warn(`Select: options share the value "${dups}"; picking a later one selects the first. Give each option its own value.`);
  }
  const root = React.useRef<any>(null);
  const list = React.useRef<any>(null);
  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chosen = React.useRef<React.ComponentRef<typeof View>>(null);
  const uid = React.useRef('md-select-' + ++selectUid).current;
  const typed = React.useRef({text: '', at: 0});
  /* Was a button opening `menuitem`s with no menu: no arrows, no Escape, no outside close, focus left
     behind. Now the WAI listbox pattern: focus moves to the selected option, ↑/↓/Home/End move, Enter
     or Space picks, Escape or Tab closes, focus returns to the field. */
  const {mounted, rise} = useOverlayMotion(open, 'hint');
  useModalFocus(open, {ref: list, onDismiss: () => setOpen(false), trap: false, mounted});
  useDismissOnBack(open, () => setOpen(false));
  /* `useModalFocus` focuses the chosen option without scrolling, so one far down the menu had the focus out of sight. */
  React.useLayoutEffect(() => { if (open) showRow(scroller.current, chosen.current); }, [open]);
  /* A bare `focus()` centres the option, moving the list and what is around it further than needed. Focus without scrolling,
     move the menu's own list, and only for a row that is still out of sight (a menu cut off by a Dialog or the bottom of the
     page) let what is around move as little as shows it: a focused option nobody can see is worse than a scroll. */
  const rows = React.useRef<any[]>([]);
  const reveal = (i: number) => {
    showRow(scroller.current, rows.current[i]);
    rows.current[i]?.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
  };
  const roving = useRovingFocus(options.length, {active: Math.max(0, selIdx), orientation: 'vertical', loop: false,
    preventScroll: true, onMove: reveal});
  React.useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    /* A tap outside closes the menu and, unless it landed on something that takes focus itself, gives
       focus back to the trigger (#77). The check runs after the browser has moved focus. */
    const off = (e: any) => {
      if (!root.current || root.current.contains(e.target)) return;
      setOpen(false);
      setTimeout(() => {
        const a = document.activeElement;
        if (!a || a === document.body) trigger.current?.focus?.({preventScroll: true});
      }, 0);
    };
    /* Focus goes back to the trigger first, so the Tab that is already under way moves on from the field, not from a menu that is about to unmount (which left focus on the page body). */
    const tab = (e: any) => { if (e.key === 'Tab') { trigger.current?.focus?.({preventScroll: true}); setOpen(false); } };
    document.addEventListener('pointerdown', off, true);
    document.addEventListener('keydown', tab, true);
    return () => { document.removeEventListener('pointerdown', off, true); document.removeEventListener('keydown', tab, true); };
  }, [open]);
  /* The line under the field, linked to the trigger with aria-describedby on the web (as TextField does), so it is
     read when the field takes focus. */
  const footerText = error && errorText ? errorText : supporting || '';
  const describedBy = footerText && IS_WEB ? uid + '-sup' : undefined;
  /* iOS has no live regions: the error is spoken there when it appears. */
  useAnnounce(error ? footerText : '');

  return (
    <View ref={root} aria-disabled={disabled || undefined} style={[{alignSelf: 'stretch'}, mounted ? {zIndex: 20} : null, style]}>
      {/* The field and its menu share a box so `top: '100%'` lands under the FIELD rather than under
          the supporting text below it. */}
      <View ref={fieldBox}>
      <Pressable
        ref={trigger}
        onPress={() => setOpen((o) => !o)}
        /* Select-only combobox pattern: Down, Up or Alt+Down open the menu (Enter and Space already press). */
        onKeyDown={(e: any) => { if (!open && !disabled && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setOpen(true); } }}
        disabled={disabled}
        accessibilityRole="button"
        /* RN publishes no aria-invalid and accessibilityState has no invalid member, so on device the error
           has to travel in the name — a hint can be switched off by the user, a name cannot. On the web it is
           the description instead, so it is not read twice. */
        accessibilityLabel={selectName({label, valueText: selected?.label, placeholder, errorText: error && !IS_WEB ? errorText || supporting : undefined})}
        aria-describedby={describedBy}
        accessibilityState={{expanded: open}}
        aria-expanded={open}
        aria-controls={open ? uid : undefined}
        aria-haspopup="listbox"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={[styles.field, corner]}>
        {/* Same anatomy as the outlined TextField it sits beside in forms: the stroke is an overlay
            (1dp, 3dp while open) so the value does not move, and the label notches into it. It used to
            float INSIDE the box, which made a select and an outlined text field in one form look like
            two different systems. */}
        <View pointerEvents="none" style={[styles.stroke, corner, {borderWidth: !disabled && (open || focused) ? 3 : 1,
          borderColor: tone.line}]} />
        {label ? (
          <Text
            numberOfLines={1}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[{position: 'absolute', zIndex: 1, pointerEvents: 'none'},
              selected || placeholder || open
                ? {top: -bodySmall.lineHeight / 2, start: 12, maxWidth: '85%', paddingHorizontal: 4, ...bodySmall,
                   backgroundColor: labelBackground ?? notchBg, color: tone.label}
                : {top: (56 - bodyLarge.lineHeight) / 2, start: 16, end: 48, ...bodyLarge, color: disabled ? tone.label : error ? colors.error : colors.onSurfaceVariant}]}>
            {/* The trailing space is the word break between the label and the value: they are sibling blocks,
                and without it the button's visible text reads "ServiceManicure", which the accessible
                name "Service, Manicure" does not contain (axe label-content-name-mismatch, WCAG 2.5.3). */}
            {label}{' '}
          </Text>
        ) : null}
        <View style={{flex: 1}}>
          <Text numberOfLines={1} style={{...bodyLarge, color: disabled ? tone.text : selected ? colors.onSurface : colors.onSurfaceVariant}}>
            {selected ? selected.label : placeholder || ' '}
          </Text>
        </View>
        <Icon name={open ? 'arrow_drop_up' : 'arrow_drop_down'} size={24} color={disabled ? tone.icon : error ? colors.error : colors.onSurfaceVariant} />
      </Pressable>
      {mounted ? (
        <Animated.View ref={list} nativeID={uid} accessibilityRole={'listbox' as any} accessibilityLabel={label} {...leavingProps(!open)}
          style={[styles.menu, corner, {backgroundColor: colors.surfaceContainer}, elevation.level2, rise(-8)]}>
          {/* Device: with another field's keyboard still up, the default gives the first tap to the scroll view, not to the option. */}
          <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" style={{maxHeight: 240}}>
            {options.map((o, i) => {
              const on = i === selIdx;
              const move = roving(i);
              /* Type a letter to jump to the next label that starts with it (`typeaheadStep`). */
              const typeahead = (e: any) => {
                move.onKeyDown(e);
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                const r = typeaheadStep(typed.current, e.key, Date.now(), options.map((x) => x.label), i);
                typed.current = r.state;
                if (r.index >= 0) {
                  e.preventDefault?.();
                  rows.current[r.index]?.focus?.({preventScroll: true});
                  reveal(r.index);
                }
              };
              return (
                <Pressable
                  /* The value, with a suffix on a repeat: two options may share a value, and a key of the value alone
                     collided. Not the index: a row keeps its identity, and its focus, when options are inserted. */
                  key={keys[i]}
                  {...move}
                  ref={(el: any) => { move.ref(el); rows.current[i] = el; if (on) chosen.current = el; }}
                  /* The leaving list is still there, right after the trigger: Tab must not land in it. */
                  tabIndex={open ? move.tabIndex : -1}
                  onKeyDown={typeahead}
                  onPress={open ? () => { onChange?.(o.value); setOpen(false); } : undefined}
                  accessibilityRole={'option' as any}
                  accessibilityState={{selected: on}}
                  /* react-native-web 0.21 does not map accessibilityState, so the web gets aria-selected itself. */
                  {...webProps({role: 'option', 'aria-selected': on})}
                  style={[styles.item, on ? {backgroundColor: colors.secondaryContainer} : null]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={{flexShrink: 1, ...bodyLarge, color: on ? colors.onSecondaryContainer : colors.onSurface}}>{o.label}</Text>
                  {/* A second signal besides the container colour (WCAG 1.4.1). */}
                  {on ? <Icon name="check" size={24} color={colors.onSecondaryContainer} /> : null}
                  </>)}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>
      ) : null}
      </View>
      {/* The live region is mounted with the field and the text arrives later: a region that appears together with
          its content is not announced by most screen readers. */}
      <View accessibilityLiveRegion="polite">
        {footerText ? (
          <Text nativeID={uid + '-sup'} style={[styles.supporting, bodySmall, {color: tone.supporting}]}>{footerText}</Text>
        ) : null}
      </View>
    </View>
  );
}
