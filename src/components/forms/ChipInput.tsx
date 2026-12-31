import React from 'react';
import {View, Text, TextInput, Pressable, StyleSheet, Platform} from '../../rn';
import {inputCaret, inputFocusReset} from '../core/focusReset.js';
import {useTheme} from '../../theme/ThemeContext';
import {webProps, type KeyEvent} from '../../webStyle';
import {Icon} from '../core/Icon';
import {withAlpha} from './TextField';
import type {PressState} from '../pressState';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {removeName} from '../collections/chipA11y';
import {useAnnounce} from '../navigation/useAnnounce';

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
  /** M3 error state for the whole field (e.g. a required list left empty): error outline, `errorText` under it, aria-invalid. */
  error?: boolean;
  /** Shown under the field while `error` is set, in place of `supporting`. */
  errorText?: string;
  style?: object;
}

let uidSeq = 0;
const IS_WEB = Platform.OS === 'web';

export function ChipInput({value = [], onChange, label = 'Tags', placeholder = 'Type and press Enter', max, validate, invalidText = 'Fix the highlighted entries', removeLabel, disabled = false, supporting, error = false, errorText, style}: ChipInputProps) {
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
  /* Error: the field's own error state, or an entry failing `validate`. Either way the outline, the supporting
     line and aria-invalid say so, as in TextField; disabled shows no error. */
  const invalid = !disabled && (error || anyBad);
  const footer = !disabled && error && errorText ? errorText : anyBad && !disabled ? invalidText : supporting || '';
  /* iOS has no live regions: the error is spoken there when it appears. */
  useAnnounce(invalid ? footer : '');
  const uid = React.useMemo(() => 'chipinput-' + ++uidSeq, []);
  /* Web: the supporting line is linked to the input so it is read on focus. RN has no describedby. */
  const describedBy = footer && IS_WEB ? uid + '-sup' : undefined;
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
  /* Disabled, no control is left inside (no input, no remove buttons), so the whole field says it: one element on a device,
     a named disabled group on the web. The state used to sit on the box alone, away from the label and supporting line. */
  const off = !disabled ? null : IS_WEB ? webProps({role: 'group', 'aria-labelledby': uid + '-label', 'aria-disabled': true}) : {accessible: true, accessibilityState: {disabled: true}};
  return (
    <View {...off} style={style}>
      <Text nativeID={uid + '-label'} style={[typescale.bodySmall, {color: disabled ? dim : invalid ? colors.error : focused ? colors.primary : colors.onSurfaceVariant, marginBottom: 6}]}>{label}</Text>
      {/* Border grows 1→3dp on focus; padding shrinks by the same 2dp so the chips do not jump. */}
      {/* react-native-web drops onHoverIn/onHoverOut on a plain View, so the web listens to the mouse directly,
          as TextField does. */}
      <View
        {...(IS_WEB ? {onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false)} as object : null)}
        onClick={(e: any) => { if (!disabled && e?.target?.tagName !== 'INPUT') inputRef.current?.focus?.(); }}
        style={[styles.box, {borderColor: disabled ? withAlpha(colors.onSurface, 0.12) : invalid ? colors.error : focused ? colors.primary : hovered ? colors.onSurface : colors.outline,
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
                {({pressed, hovered: over, focused: on}: PressState) => (<>
                  <TouchTarget slop={removeSlop} />
                  <StateLayer color={bad ? colors.onErrorContainer : colors.onSurface} radius={8} pressed={pressed} hovered={over} focused={on} />
                  <Icon name="close" size={16} color={bad ? colors.onErrorContainer : colors.onSurfaceVariant} />
                </>)}
              </Pressable>}
            </View>
          );
        })}
        {!full && !disabled ? (
          <TextInput
            ref={inputRef}
            cursorColor={invalid ? colors.error : colors.primary}
            returnKeyType="done"
            value={text}
            onChangeText={(t) => (/[,\n]/.test(t) ? add(t) : setText(t))}
            onKeyPress={onKey}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); if (text.trim()) add(text); }}
            placeholder={value.length ? '' : placeholder}
            placeholderTextColor={colors.onSurfaceVariant}
            accessibilityLabel={label + ', ' + value.length + ' added' + (invalid && footer && !IS_WEB ? ', ' + footer : '')}
            {...({'aria-describedby': describedBy, 'aria-invalid': invalid || undefined} as object)}
            style={[typescale.bodyLarge, styles.input, {color: colors.onSurface}, inputFocusReset(Platform.OS === 'web'), inputCaret(Platform.OS === 'web', invalid ? colors.error : colors.primary)]}
          />
        ) : null}
      </View>
      {/* The live region is mounted with the field and the text arrives later: a region that appears together with its
          content is not announced by most screen readers. The counter stays out of it. */}
      <View style={footer || max != null ? {flexDirection: 'row', gap: 16, marginTop: 4, marginHorizontal: 16} : null}>
        <View accessibilityLiveRegion="polite" style={{flex: 1}}>
          {footer ? <Text nativeID={uid + '-sup'} style={[typescale.bodySmall, {color: disabled ? dim : invalid ? colors.error : colors.onSurfaceVariant}]}>{footer}</Text> : null}
        </View>
        {max != null ? <Text aria-hidden style={[typescale.bodySmall, {color: disabled ? dim : colors.onSurfaceVariant, fontVariant: ['tabular-nums']}]}>{value.length}/{max}</Text> : null}
      </View>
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
