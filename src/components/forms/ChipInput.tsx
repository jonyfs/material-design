import React from 'react';
import {View, Text, TextInput, Pressable, StyleSheet, Platform} from '../../rn';
import {inputFocusReset} from '../core/focusReset.js';
import {useTheme} from '../../theme/ThemeContext';
import type {KeyEvent} from '../../webStyle';
import {Icon} from '../core/Icon';
import {withAlpha} from './TextField';
import {TouchTarget, useSlop} from '../TouchTarget';
import {removeName} from '../collections/chipA11y';

/**
 * Free-form tags typed into a field — skills, ingredients, email recipients.
 *
 * Enter or comma commits the current text as a chip; Backspace on an empty field selects the last chip
 * first and removes it on the second press. Removing on the first press is the classic bug: one stray
 * Backspace deletes a recipient the user never meant to touch.
 *
 * Pasting "a, b, c" splits into three chips. Duplicates are ignored (case-insensitively) rather than
 * added twice, and `validate` can reject a value — an invalid email stays as an error-coloured chip
 * instead of silently disappearing, so the user can see and fix it.
 */
export interface ChipInputProps {
  value?: string[];
  onChange?: (tags: string[]) => void;
  label?: string;
  /** Accessible name of each remove button: the full text, or a function of the chip text. Defaults to `Remove <text>`. */
  removeLabel?: string | ((label: string) => string);
  placeholder?: string;
  max?: number;
  validate?: (tag: string) => boolean;
  /** M3 disabled: outline at on-surface 12%, text and chips at 38%, remove buttons hidden. */
  disabled?: boolean;
  supporting?: string;
  /** Said under the field while any entry fails `validate`, so the problem is not only a colour. */
  invalidText?: string;
  style?: object;
}

export function ChipInput({value = [], onChange, label = 'Tags', placeholder = 'Type and press Enter', max, validate, invalidText = 'Fix the highlighted entries', removeLabel, disabled = false, supporting, style}: ChipInputProps) {
  const {colors, typescale, shape} = useTheme();
  /* The remove glyph is 16dp in a 32dp chip. Vertical reach stops at the chip's edge (8dp) plus half the 6dp row gap
     (3dp), so the rows above and below keep their own presses; sideways it stops at the chip's 6dp padding. That is
     28 x 38dp: 48 would reach into the next chip. */
  const removeSlop = useSlop(16, 16, {x: 6, y: 11});
  const [text, setText] = React.useState('');
  const [armed, setArmed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const inputRef = React.useRef<any>(null);
  const dim = withAlpha(colors.onSurface, 0.38);
  const anyBad = validate ? value.some((t) => !validate(t)) : false;
  const full = max != null && value.length >= max;
  const add = (raw: string) => {
    const parts = raw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    const seen = new Set(value.map((v) => v.toLowerCase()));
    const next = [...value];
    for (const p of parts) if (!seen.has(p.toLowerCase()) && (max == null || next.length < max)) { next.push(p); seen.add(p.toLowerCase()); }
    if (next.length !== value.length) onChange?.(next);
    setText('');
  };
  const remove = (i: number) => onChange?.(value.filter((_, k) => k !== i));
  const onKey = (e: KeyEvent) => {
    const k = e.nativeEvent.key;
    if ((k === 'Enter' || k === ',') && text.trim()) { e.preventDefault?.(); add(text); }
    else if (k === 'Backspace' && !text && value.length) { if (armed) { remove(value.length - 1); setArmed(false); } else setArmed(true); }
    else setArmed(false);
  };
  return (
    <View style={style}>
      <Text style={[typescale.bodySmall, {color: disabled ? dim : focused ? colors.primary : colors.onSurfaceVariant, marginBottom: 6}]}>{label}</Text>
      {/* Border grows 1→3dp on focus; padding shrinks by the same 2dp so the chips do not jump. */}
      <View
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        aria-disabled={disabled || undefined}
        onClick={(e: any) => { if (!disabled && e?.target?.tagName !== 'INPUT') inputRef.current?.focus?.(); }}
        style={[styles.box, {borderColor: disabled ? withAlpha(colors.onSurface, 0.12) : focused ? colors.primary : hovered ? colors.onSurface : colors.outline,
          borderWidth: focused ? 3 : 1, padding: focused ? 6 : 8, borderRadius: shape.extraSmall}]}>
        {value.map((t, i) => {
          const bad = validate ? !validate(t) : false;
          const sel = armed && i === value.length - 1;
          return (
            <View key={t + i} style={[styles.chip, {borderRadius: shape.small,
              backgroundColor: disabled ? withAlpha(colors.onSurface, 0.12) : bad ? colors.errorContainer : sel ? colors.secondaryContainer : colors.surfaceContainerHigh,
              borderColor: sel ? colors.primary : 'transparent', maxWidth: '100%'}]}>
              <Text numberOfLines={1} style={[typescale.labelLarge, {flexShrink: 1, color: disabled ? dim : bad ? colors.onErrorContainer : colors.onSurface}]}>{t}</Text>
              {disabled ? null : <Pressable onPress={() => remove(i)} accessibilityRole="button" accessibilityLabel={removeName(t, removeLabel)} hitSlop={14}>
                <TouchTarget slop={removeSlop} />
                <Icon name="close" size={16} color={bad ? colors.onErrorContainer : colors.onSurfaceVariant} />
              </Pressable>}
            </View>
          );
        })}
        {!full && !disabled ? (
          <TextInput
            ref={inputRef}
            focusRing={false}
            cursorColor={colors.primary}
            returnKeyType="done"
            value={text}
            onChangeText={(t) => (/[,\n]/.test(t) ? add(t) : setText(t))}
            onKeyPress={onKey}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); if (text.trim()) add(text); }}
            placeholder={value.length ? '' : placeholder}
            placeholderTextColor={colors.onSurfaceVariant}
            accessibilityLabel={label + ', ' + value.length + ' added'}
            style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}, inputFocusReset(Platform.OS === 'web')]}
          />
        ) : null}
      </View>
      {supporting || anyBad || max != null ? (
        <View style={{flexDirection: 'row', gap: 16, marginTop: 4, marginHorizontal: 16}}>
          <Text accessibilityLiveRegion={anyBad ? 'polite' : undefined} style={[typescale.bodySmall, {flex: 1, color: disabled ? dim : anyBad ? colors.error : colors.onSurfaceVariant}]}>{anyBad ? invalidText : supporting || ''}</Text>
          {max != null ? <Text aria-hidden style={[typescale.bodySmall, {color: disabled ? dim : colors.onSurfaceVariant, fontVariant: ['tabular-nums']}]}>{value.length}/{max}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: 8, minHeight: 56},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingStart: 10, paddingEnd: 6, height: 32, borderWidth: 1},
  /* `width: 'auto'` + a basis: the shim gives inputs `width: 100%`, which made this one wrap onto its own
     row under the chips and left an empty line in every filled box. */
  input: {flexGrow: 1, flexShrink: 1, flexBasis: 96, width: 'auto', minWidth: 64, height: 32, paddingVertical: 4, paddingHorizontal: 4},
});
