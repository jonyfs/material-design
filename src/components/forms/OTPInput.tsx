import React from 'react';
import {denseFontScale, DENSE_MAX_FONT_SCALE} from '../../fontScale.js';
import {View, Text, TextInput, Pressable, StyleSheet, useWindowDimensions} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {withAlpha} from './TextField';
import {useAnnounce} from '../navigation/useAnnounce';
import {cleanCode, isInsertion, caretHeight as caretHeightFor} from './otpCode.js';

/**
 * A one-time code — the 4–8 digits sent by SMS or email to confirm a sign-in.
 *
 * ONE hidden input, drawn as N cells. The common build is N separate inputs with focus hopping between
 * them, and it breaks the three things that matter most for this field: paste lands only the first digit
 * into the first box, platform SMS autofill (`oneTimeCode` / `autocomplete="one-time-code"`) has no single
 * field to fill, and Backspace across boxes needs custom focus code that each platform gets subtly wrong.
 * With one input all three are free — paste, autofill and deletion are just text editing — and the cells
 * are a rendering of `value`, nothing more.
 *
 * `onComplete` fires once when the last digit arrives, which is the moment to submit. Do not also make
 * the user press a button: a code that is complete is a code they meant to send.
 *
 * The error state colours every cell and clears on the next keystroke, the same contract as the masked
 * fields, so a wrong code does not keep shouting while the user is already fixing it.
 */
export interface OTPInputProps {
  length?: number;
  value?: string;
  onChangeText?: (code: string) => void;
  onComplete?: (code: string) => void;
  /** Accept letters too. Most codes are digits; some email codes are alphanumeric. */
  alphanumeric?: boolean;
  /** Draw a dot instead of each character, for codes shown over someone's shoulder. A screen reader does not read them either. */
  secure?: boolean;
  error?: boolean;
  errorText?: string;
  label?: string;
  /** `cells` (default): one box per character. `single`: one visible field with letter spacing, better for paste and password managers. */
  variant?: 'cells' | 'single';
  autoFocus?: boolean;
  disabled?: boolean;
  style?: object;
}

export function OTPInput({
  length = 6, value = '', onChangeText, onComplete, alphanumeric = false, secure = false,
  error = false, errorText, label = 'Verification code', variant = 'cells', autoFocus, disabled, style,
}: OTPInputProps) {
  const {colors, typescale, shape} = useTheme();
  /* The digit grows with the system font size up to the dense cap, so the caret does too: a fixed 24dp bar in a
     cell that is 48dp of text at 2x read as a stub. (On the web the font scale is always 1.) */
  const {fontScale} = useWindowDimensions();
  const caretHeight = caretHeightFor(fontScale, DENSE_MAX_FONT_SCALE);
  const ref = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = React.useState(false);
  const fired = React.useRef('');
  /* iOS has no live regions: the error is spoken there when it appears. */
  useAnnounce((error && errorText) || '');

  const clean = (t: string) => cleanCode(t, length, alphanumeric);
  const onText = (t: string) => {
    const c = clean(t);
    /* A full code takes no more characters. The caret is not drawn in the cells, so one typed away from the end would push the
       others along and send another code. */
    if (c === value || (value.length === length && isInsertion(t, value))) return;
    onChangeText?.(c);
    if (c.length === length && fired.current !== c) { fired.current = c; onComplete?.(c); }
    if (c.length < length) fired.current = '';
  };
  /* A split grouping (3 + 3, 4 + 4) is how a person reads a code off a screen, so even lengths get a gap
     in the middle. It is spacing, not a hyphen, because a typed hyphen would land in the value. */
  const half = length % 2 === 0 && length >= 6 ? length / 2 : -1;
  const active = Math.min(value.length, length - 1);

  const name = label + ', ' + length + (alphanumeric ? ' characters' : ' digits') + (error && errorText ? ', ' + errorText : '');
  if (variant === 'single') {
    /* The same contract in one visible field. Letter spacing spreads the characters the way the cells do;
       the field is wide enough for `length` characters and never wider than its container. */
    const border = disabled ? withAlpha(colors.onSurface, 0.12) : error ? colors.error : focused ? colors.primary : colors.outline;
    return (
      <View style={[styles.root, style]}>
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          /* No native maxLength here: it would cut a pasted "123 456" to "123 45" before cleanCode removes the space. */
          keyboardType={alphanumeric ? 'default' : 'number-pad'}
          inputMode={alphanumeric ? 'text' : 'numeric'}
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoCapitalize={alphanumeric ? 'characters' : 'none'}
          secureTextEntry={secure}
          autoFocus={autoFocus}
          editable={!disabled}
          accessibilityLabel={name}
          {...denseFontScale}
          style={[typescale.headlineSmall, styles.singleField, {
            width: Math.min(length * 28 + 32, 400), maxWidth: '100%', letterSpacing: 12, textAlign: 'center',
            color: disabled ? withAlpha(colors.onSurface, 0.38) : error ? colors.onErrorContainer : colors.onSurface,
            borderColor: border, borderWidth: focused ? 3 : error ? 2 : 1, borderRadius: shape.small,
            backgroundColor: disabled ? withAlpha(colors.onSurface, 0.04) : error ? colors.errorContainer : colors.surfaceContainerHighest,
          }]}
        />
        {/* Mounted with the field so the error text is announced when it arrives. */}
        <View accessibilityLiveRegion="polite">
          {error && errorText ? <Text style={[typescale.bodySmall, styles.err, {color: colors.error}]}>{errorText}</Text> : null}
        </View>
      </View>
    );
  }

  const renderCell = (i: number) => {
          const ch = value[i] || '';
          const isActive = focused && i === active;
          /* Empty cells use `outline` too: `outlineVariant` is decoration-only (<3:1) and made the empty
             cells look disabled next to the filled ones. */
          const border = disabled ? withAlpha(colors.onSurface, 0.12) : error ? colors.error : isActive ? colors.primary : colors.outline;
          return (
            <View
              key={i}
              aria-hidden
              accessibilityElementsHidden
              style={[styles.cell, {
                borderColor: border, borderWidth: isActive ? 3 : error ? 2 : 1, borderRadius: shape.small,
                backgroundColor: disabled ? withAlpha(colors.onSurface, 0.04) : error ? colors.errorContainer : colors.surfaceContainerHighest,
              }]}>
              <Text {...denseFontScale} style={[typescale.headlineSmall, {color: disabled ? withAlpha(colors.onSurface, 0.38) : error ? colors.onErrorContainer : colors.onSurface}]}>
                {ch ? (secure ? '•' : ch) : ''}
              </Text>
              {isActive && !ch ? <View style={[styles.caret, {height: caretHeight, backgroundColor: colors.primary}]} /> : null}
            </View>
          );
  };

  return (
    <View style={[styles.root, style]}>
      <Pressable onPress={() => ref.current?.focus?.()} disabled={disabled} accessible={false} style={styles.row}>
        {(half > 0 ? [[0, half], [half, length]] as [number, number][] : [[0, length] as [number, number]]).map(([from, to], gi) => (
          <View key={gi} style={styles.group}>{Array.from({length: to - from}, (_, k) => renderCell(from + k))}</View>
        ))}
      </Pressable>
      {/* Laid over the cells, transparent, so a tap anywhere lands focus and the platform's paste menu
          and autofill suggestion attach to a real field in the right place. */}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        /* No native maxLength, as in the single field: it would cut a pasted "123 456" before cleanCode removes the space. */
        keyboardType={alphanumeric ? 'default' : 'number-pad'}
        inputMode={alphanumeric ? 'text' : 'numeric'}
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoCapitalize={alphanumeric ? 'characters' : 'none'}
        /* The dots are only drawn: without this a screen reader reads the code from the input. The keyboard and the
           one-time-code hints above stay, and both are valid on a password field. */
        secureTextEntry={secure}
        autoFocus={autoFocus}
        editable={!disabled}
        caretHidden
        accessibilityLabel={name}
        {...denseFontScale}
        style={[styles.input, {color: 'transparent'}]}
      />
      <View accessibilityLiveRegion="polite">
        {error && errorText ? <Text style={[typescale.bodySmall, styles.err, {color: colors.error}]}>{errorText}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {alignSelf: 'flex-start', position: 'relative', maxWidth: '100%'},
  /* A code reads left to right in every locale; mirrored under RTL the first digit typed landed in the
     right-most cell. */
  row: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 8, direction: 'ltr', maxWidth: '100%'},
  group: {flexDirection: 'row', gap: 4},
  /* 48 wide when there is room; shrinks (never below 28) so six cells plus gaps fit a 360dp phone with
     16dp gutters instead of scrolling the page sideways. The whole row is the tap target. */
  cell: {width: 48, flexShrink: 1, minWidth: 28, minHeight: 56, alignItems: 'center', justifyContent: 'center'},
  caret: {position: 'absolute', width: 2, height: 24},
  input: {position: 'absolute', top: 0, start: 0, end: 0, bottom: 0, opacity: 0.01, fontSize: 1},
  err: {marginTop: 6},
  singleField: {minHeight: 56, paddingHorizontal: 12},
});
