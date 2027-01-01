import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import type {KeyboardTypeOptions} from 'react-native';
import {TextField} from './TextField';
import CF from './codeFormats';

/**
 * A text field that formats and validates a document or code number as it is typed.
 *
 * Three decisions carry most of the value here.
 *
 * IT VALIDATES ON BLUR, NOT ON EVERY KEYSTROKE. A CPF is invalid for the first ten characters you type,
 * and a field that says so is scolding the user for not having finished. Errors appear when the field
 * is left, or when the value reaches full length; once a field HAS errored it re-checks on every
 * keystroke, so the message clears the moment the correction lands. That asymmetry is the whole
 * behaviour — late to complain, quick to forgive.
 *
 * IT REPORTS THE RAW VALUE AND THE VALIDITY, NOT THE MASKED STRING. `onChangeText` hands back digits
 * only, because punctuation is a display concern and every caller that forgets to strip it ships a bug
 * to their backend. `onValidChange` says whether it currently passes, so a form can gate submission
 * without re-implementing the check.
 *
 * THE ERROR TEXT SAYS WHAT TO DO. "Invalid CPF" tells a user nothing they did not already suspect;
 * "A CPF has 11 digits and valid check digits" tells them where to look. Each format carries its own
 * wording in `codeFormats.js`, in English; the Brazilian acronyms stay as proper names. Override the
 * generic copy with `labels`.
 *
 * The formats with a real check digit actually verify it — see that file for why a mask alone is worth
 * little. `showExample` puts a correctly-formed value in the supporting line, which is faster to copy
 * the shape from than any description.
 */
export interface MaskedFieldProps {
  format?: 'cpf' | 'cnpj' | 'cep' | 'phoneBR' | 'cnh' | 'pis' | 'tituloEleitor' | 'placa'
    | 'processoCNJ' | 'boleto' | 'iban' | 'card' | 'imei' | 'isbn' | 'gtin' | 'zipUS' | 'ssnUS' | 'postcodeUK';
  /**
   * The raw value (digits or characters, no punctuation). Controlled: keep it in step with the raw value
   * `onChangeText` reports. The field re-reads `value` only when it CHANGES, so a parent that never passes the typed
   * value back cannot clear the field by setting `value=""` again (the prop did not change). To reset such a
   * field, pass the typed value back, or remount it with a new `key`.
   */
  value?: string;
  label?: string;
  variant?: 'filled' | 'outlined';
  supporting?: string;
  showExample?: boolean;
  disabled?: boolean;
  required?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (raw: string, formatted: string) => void;
  onValidChange?: (valid: boolean) => void;
  accessibilityLabel?: string;
  /** Generic wording; format-specific hints live in `codeFormats.js`. */
  labels?: {required?: string; example?: string};
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
});

export function MaskedField({
  format = 'cpf', value = '', label, variant = 'outlined', supporting, showExample = true,
  disabled = false, required = false, leading, trailing,
  onChangeText, onValidChange, accessibilityLabel, labels, style,
}: MaskedFieldProps) {
  const spec = CF.FORMATS[format] || CF.FORMATS.cpf;
  const [text, setText] = React.useState(() => CF.format(format, value));
  const [touched, setTouched] = React.useState(false);
  const raw = CF.rawFor(format, text);
  /* Controlled: a parent that clears or prefills the form after mount (value="" after submit) must be shown.
     Typing reports the raw digits up and the parent hands the same raw back, so that round trip is a no-op. */
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- typing also writes `text`, so it is not derived; a changed `value` is followed after the commit, keyed on `value` alone
    if (CF.rawFor(format, CF.format(format, value)) !== CF.rawFor(format, text)) setText(CF.format(format, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  /* `maskFor`, not `spec.mask`: three formats carry a FUNCTION for their mask since variable-length
     formats needed one, and a function has no `.match`. Reading the field directly threw on every
     render and blanked the whole card — the dynamic-mask change had one consumer and this was it. */
  const slots = (CF.maskFor(spec, raw).match(/[#A*]/g) || []).length;
  const full = raw.length >= slots;
  const valid = CF.validate(format, text);
  // Once it has complained, keep checking every keystroke so the message clears as soon as it is fixed.
  const showError = !disabled && (touched || full) && raw.length > 0 && !valid;
  const emptyError = !disabled && touched && required && raw.length === 0;

  const lastValid = React.useRef<boolean | null>(null);
  React.useEffect(() => {
    const v = raw.length > 0 && valid;
    if (lastValid.current !== v) { lastValid.current = v; onValidChange?.(v); }
  }, [raw, valid, onValidChange]);

  const change = (next: string) => {
    const formatted = CF.format(format, next);
    setText(formatted);
    onChangeText?.(CF.rawFor(format, formatted), formatted);
  };

  /* The accessible name is the field's own, and only that. RN has no aria-invalid, so TextField already
     appends its `errorText` to the announced name — passing the hint here as well said it twice. */
  return (
    <View style={[styles.root, style]}>
      <TextField
        variant={variant}
        label={label || spec.label}
        value={text}
        onChangeText={change}
        onBlur={() => setTouched(true)}
        keyboardType={spec.keyboard as KeyboardTypeOptions}
        disabled={disabled}
        required={required}
        error={showError || emptyError}
        errorText={emptyError ? (labels?.required ?? 'This field is required') : showError ? spec.hint : undefined}
        supporting={!showError && !emptyError
          ? (supporting || (showExample && spec.example ? (labels?.example ?? 'Example') + ': ' + spec.example : undefined))
          : undefined}
        leading={leading}
        trailing={trailing}
        accessibilityLabel={accessibilityLabel || label || spec.label}
      />
    </View>
  );
}

/**
 * The format table, exported so a form can drive a picker from it or reuse a validator server-side
 * without importing the component.
 */
export function useCodeFormats() {
  return CF.FORMATS;
}
