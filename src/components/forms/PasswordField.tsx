import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import type {PressState} from '../pressState';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useMinTarget, useSlop} from '../TouchTarget';
import {scaleCap} from '../targetSlop';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {TextField, withAlpha} from './TextField';

/**
 * A password field with a reveal toggle and, for new passwords, a strength meter and the rules.
 *
 * `mode="new"` vs `mode="current"` is the important prop. Signing in, the meter is noise and the rules
 * leak your policy to someone guessing; creating a password, they are the whole point. It also sets the
 * autofill hint (`new-password` / `current-password`), which is what makes a password manager offer to
 * GENERATE one on sign-up instead of filling the old one.
 *
 * Strength is scored on length and character variety, not on a list of required classes — "a long
 * passphrase" beats "P@ss1" and the meter should say so. The rules list shows which are met as the user
 * types; it is announced politely, never as an error, until submit.
 */
export interface PasswordFieldProps {
  value?: string;
  onChangeText?: (v: string) => void;
  label?: string;
  mode?: 'current' | 'new';
  /** Wording, so the field can be translated: the show/hide toggle names and the four strength words
   *  (weak to strong). Defaults are English. The toggle's state is `accessibilityState.expanded`
   *  (it discloses the value), not `checked`. */
  labels?: {show?: string; hide?: string; strength?: [string, string, string, string]};
  /** Shown as a checklist in `new` mode. */
  rules?: {label: string; test: (v: string) => boolean}[];
  error?: boolean;
  errorText?: string;
  supporting?: string;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  onSubmitEditing?: (e: any) => void;
  variant?: 'filled' | 'outlined';
  style?: object;
}

export const DEFAULT_RULES = [
  {label: 'At least 10 characters', test: (v: string) => v.length >= 10},
  {label: 'A number or a symbol', test: (v: string) => /[\d\W_]/.test(v)},
  {label: 'Upper and lower case', test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v)},
];

export function passwordStrength(v = '') {
  if (!v) return 0;
  let s = Math.min(2, Math.floor(v.length / 6));
  s += [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length >= 3 ? 1 : 0;
  s += v.length >= 16 ? 1 : 0;
  return Math.min(4, s);
}

export function PasswordField({value = '', onChangeText, label = 'Password', mode = 'current', rules = DEFAULT_RULES, error, errorText, supporting, labels, disabled = false, required, autoFocus, onSubmitEditing, variant = 'outlined', style}: PasswordFieldProps) {
  const {colors, typescale} = useTheme();
  const [show, setShow] = React.useState(false);
  /* A 24dp icon in a 56dp field: 12dp above and below reach 48dp inside the field's own height; 4dp a side keeps off the input. */
  const min = useMinTarget();
  const slop = useSlop(24, 24, {x: scaleCap(4, 24, min), y: scaleCap(12, 24, min)});
  const score = passwordStrength(value);
  const TONE = [colors.outlineVariant, colors.error, colors.tertiary, colors.secondary, colors.primary];
  const WORD = ['', ...(labels?.strength ?? ['Weak', 'Fair', 'Good', 'Strong'])];
  return (
    <View style={style}>
      <TextField
        variant={variant}
        supporting={supporting}
        disabled={disabled}
        required={required}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        returnKeyType={mode === 'new' ? 'next' : 'go'}
        label={label}
        value={value}
        onChangeText={onChangeText}
        error={error}
        errorText={errorText}
        inputProps={{secureTextEntry: !show, autoComplete: mode === 'new' ? 'new-password' : 'current-password', autoCapitalize: 'none', autoCorrect: false}}
        trailing={
          <Pressable onPress={() => setShow((s) => !s)} disabled={disabled} accessibilityRole="button" accessibilityLabel={show ? (labels?.hide ?? 'Hide password') : (labels?.show ?? 'Show password')}
            accessibilityState={{expanded: show}} aria-expanded={show} hitSlop={slop}>
            {({pressed, hovered, focused}: PressState) => (<>
              <TouchTarget slop={slop} />
              {disabled ? null : <StateLayer color={colors.onSurface} radius={12} pressed={pressed} hovered={hovered} focused={focused} />}
              <Icon name={show ? 'visibility_off' : 'visibility'} size={24} color={disabled ? withAlpha(colors.onSurface, 0.38) : colors.onSurfaceVariant} />
            </>)}
          </Pressable>
        }
      />
      {mode === 'new' && value ? (
        <View style={styles.meta}>
          <View style={styles.bars}>
            {[1, 2, 3, 4].map((i) => <View key={i} style={[styles.bar, {backgroundColor: i <= score ? TONE[score] : colors.surfaceContainerHighest}]} />)}
          </View>
          <Text accessibilityLiveRegion="polite" style={[typescale.labelMedium, {color: TONE[score]}]}>{WORD[score]}</Text>
        </View>
      ) : null}
      {mode === 'new' ? (
        <View style={styles.rules}>
          {rules.map((r) => {
            const ok = r.test(value);
            return (
              <View key={r.label} style={styles.rule} accessibilityLabel={r.label + (ok ? ', met' : ', not met')}>
                <Icon name={ok ? 'check_circle' : 'radio_button_unchecked'} size={16} color={ok ? colors.primary : colors.onSurfaceVariant} />
                <Text style={[typescale.bodySmall, {color: ok ? colors.onSurface : colors.onSurfaceVariant}]}>{r.label}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  meta: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8},
  bars: {flex: 1, flexDirection: 'row', gap: 4},
  bar: {flex: 1, height: 4, borderRadius: 2},
  rules: {gap: 4, marginTop: 8},
  rule: {flexDirection: 'row', alignItems: 'center', gap: 6},
});
