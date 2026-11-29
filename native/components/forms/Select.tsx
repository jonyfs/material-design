import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, useModalFocus, useRovingFocus, useParentBackground} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';
import {Icon} from '../core/Icon.tsx';
import {fieldTones} from './TextField.tsx';

/**
 * A menu-backed select — the field looks like a TextField, and tapping it opens a menu of options.
 *
 * The web build used a native `<select>` plus a styled trigger; RN has no `<select>`, so the menu is a
 * component. It is ABSOLUTELY positioned below the field, not in flow: an in-flow menu pushed every
 * control under it down the form on open and pulled them back up on close, so choosing a country made
 * the whole page jump — a menu is an overlay in every design system, M3 included. RN supports absolute
 * positioning and `zIndex` on both platforms, so no portal is needed for this; a Modal is only needed
 * to escape an `overflow: hidden` ancestor, which is a different problem and stays the caller's.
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
  field: {flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingStart: 16, paddingEnd: 12, gap: 16, borderRadius: 4, position: 'relative'},
  stroke: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 4},
  supporting: {marginTop: 4, marginHorizontal: 16, fontSize: 12, lineHeight: 16},
  /* `top: '100%'` puts it directly under the field; `left/right: 0` matches its width. zIndex keeps it
     over later siblings, which on Android also needs the elevation it already carries. */
  menu: {position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, borderRadius: 4, paddingVertical: 8, overflow: 'hidden', zIndex: 20},
  item: {paddingHorizontal: 16, paddingVertical: 12},
});

export function Select({
  label, value, options = [], supporting, error = false, errorText,
  disabled = false, onChange, placeholder = 'Select', labelBackground, style,
}: SelectProps) {
  const {colors, elevation, typescale} = useTheme();
  const [open, setOpen] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const fieldBox = React.useRef<any>(null);
  const notchBg = useParentBackground(fieldBox, labelBackground == null, colors.surface);
  /* Same M3 state colours as TextField, disabled included (outline at on-surface 12%, text 38%) —
     replacing the whole-field 38% fade. */
  const tone = fieldTones(colors, {focused: open, hovered: hovered && !open, error, disabled, outlined: true});
  const selected = options.find((o) => o.value === value);
  const root = React.useRef<any>(null);
  const list = React.useRef(null);
  /* Was a button opening `menuitem`s with no menu: no arrows, no Escape, no outside close, focus left
     behind. Now the WAI listbox pattern: focus moves to the selected option, ↑/↓/Home/End move, Enter
     or Space picks, Escape or Tab closes, focus returns to the field. */
  useModalFocus(open, {ref: list, onDismiss: () => setOpen(false), trap: false});
  const roving = useRovingFocus(options.length, {active: Math.max(0, options.findIndex((o) => o.value === value)), orientation: 'vertical', loop: false});
  React.useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const off = (e: any) => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
    const tab = (e: any) => { if (e.key === 'Tab') setOpen(false); };
    document.addEventListener('pointerdown', off, true);
    document.addEventListener('keydown', tab, true);
    return () => { document.removeEventListener('pointerdown', off, true); document.removeEventListener('keydown', tab, true); };
  }, [open]);
  /* Same three-state colour as TextField: error wins over focus, focus over rest. A select IS a
     field in M3 — omitting its error state made a required dropdown unable to show one. */
  const activeColor = error ? colors.error : open ? colors.primary : colors.outline;

  return (
    <View ref={root} aria-disabled={disabled || undefined} style={[{alignSelf: 'stretch'}, open ? {zIndex: 20} : null, style]}>
      {/* The field and its menu share a box so `top: '100%'` lands under the FIELD rather than under
          the supporting text below it. */}
      <View ref={fieldBox}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        accessibilityRole="button"
        /* RN publishes no aria-invalid and accessibilityState has no invalid member, so the error
           has to travel in the name — a hint can be switched off by the user, a name cannot. */
        accessibilityLabel={error && (errorText || supporting) ? `${label}, ${errorText || supporting}` : label}
        accessibilityState={{expanded: open}}
        aria-haspopup="listbox"
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={styles.field}>
        {/* Same anatomy as the outlined TextField it sits beside in forms: the stroke is an overlay
            (1dp, 3dp while open) so the value does not move, and the label notches into it. It used to
            float INSIDE the box, which made a select and an outlined text field in one form look like
            two different systems. */}
        <View pointerEvents="none" style={[styles.stroke, {borderWidth: open ? 3 : 1,
          borderColor: tone.line}]} />
        {label ? (
          <Text
            numberOfLines={1}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[{position: 'absolute', zIndex: 1, pointerEvents: 'none'},
              selected || placeholder || open
                ? {top: -8, start: 12, maxWidth: '85%', paddingHorizontal: 4, fontSize: 12, lineHeight: 16,
                   backgroundColor: labelBackground ?? notchBg, color: tone.label}
                : {top: 16, start: 16, end: 48, fontSize: 16, lineHeight: 24, color: disabled ? tone.label : error ? colors.error : colors.onSurfaceVariant}]}>
            {label}
          </Text>
        ) : null}
        <View style={{flex: 1}}>
          <Text numberOfLines={1} style={{fontSize: 16, lineHeight: 24, color: disabled ? tone.text : selected ? colors.onSurface : colors.onSurfaceVariant}}>
            {selected ? selected.label : placeholder || ' '}
          </Text>
        </View>
        <Icon name={open ? 'arrow_drop_up' : 'arrow_drop_down'} size={24} color={disabled ? tone.icon : error ? colors.error : colors.onSurfaceVariant} />
      </Pressable>
      {open ? (
        <View ref={list} accessibilityRole={'listbox' as any} accessibilityLabel={label} style={[styles.menu, {backgroundColor: colors.surfaceContainer}, elevation.level2]}>
          <ScrollView style={{maxHeight: 240}}>
            {options.map((o, i) => {
              const on = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  {...roving(i)}
                  onPress={() => { onChange?.(o.value); setOpen(false); }}
                  accessibilityRole={'option' as any}
                  accessibilityState={{selected: on}}
                  style={({hovered}: any) => [styles.item, on ? {backgroundColor: colors.secondaryContainer} : hovered ? {backgroundColor: colors.onSurface + '14'} : null]}>
                  <Text style={{fontSize: 16, color: on ? colors.onSecondaryContainer : colors.onSurface}}>{o.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
      </View>
      {error && errorText ? (
        <Text accessibilityLiveRegion="polite" style={[styles.supporting, {color: tone.supporting}]}>{errorText}</Text>
      ) : supporting ? (
        <Text style={[styles.supporting, {color: tone.supporting}]}>{supporting}</Text>
      ) : null}
    </View>
  );
}
