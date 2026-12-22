import React from 'react';
import {View, Text, TextInput, Pressable, StyleSheet, Platform, useParentBackground} from '../../rn';
import type {KeyboardTypeOptions, TextInputProps} from '../../rn';
import {TouchTarget, useSlop} from '../TouchTarget';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useTheme} from '../../theme/ThemeContext';
import {textFace} from '../../theme/typeface.js';
import {inputFocusReset, inputCaret} from '../core/focusReset.js';
import {fieldName} from './fieldName';
import {FieldLabel} from './FieldLabel';
import {Icon} from '../core/Icon';
import {useAnnounce} from '../navigation/useAnnounce';

/**
 * Filled or outlined text field with a floating label.
 *
 * The label floats whenever the field is focused OR has a value — the M3 rule. Filled fields float it
 * inside the container; outlined fields notch it into the outline, which is what tells the two variants
 * apart at a glance (floating it inside an outlined box made it read as a filled field with a border).
 * The move is a short spring on every platform; reduced motion crossfades the label instead (see `FieldLabel`).
 *
 * The outline and the active indicator are drawn by an overlay, not by the container's border, so the
 * 1dp → 3dp focus change does not push the value and the label by 2px every time the field is entered.
 * Hover darkens the indicator and, on filled fields, adds the 8% state layer.
 *
 * Disabled follows the M3 tokens instead of fading the whole field to 38%: text, label, icons and
 * supporting text at on-surface 38%, the filled container at on-surface 4% with a 38% indicator, the
 * outline at on-surface 12%. A uniformly faded field kept the hover layer, the text cursor and the
 * focus colours of a live one, and its outline dropped below anything the eye reads as a boundary.
 *
 * Supporting text is wired to the input with `aria-describedby` on the web, so it is read with the
 * field rather than only being visible; an error that appears while typing is announced politely (spoken on iOS,
 * which has no live regions).
 *
 * TextInput itself comes from the seam. In the browser preview the shim renders a DOM input so the
 * field is real and typeable; on device it is the platform TextInput.
 */
export interface TextFieldProps {
  variant?: 'filled' | 'outlined' | undefined;
  label?: string | undefined;
  value?: string | undefined;
  placeholder?: string | undefined;
  supporting?: string | undefined;
  error?: boolean | undefined;
  errorText?: string | undefined;
  disabled?: boolean | undefined;
  leading?: React.ReactNode | undefined;
  trailing?: React.ReactNode | undefined;
  onChangeText?: ((text: string) => void) | undefined;
  keyboardType?: KeyboardTypeOptions | undefined;
  secureTextEntry?: boolean | undefined;
  multiline?: boolean | undefined;
  /** Chained with the internal handler that floats the label — see `inputProps`. */
  onFocus?: TextInputProps['onFocus'] | undefined;
  onBlur?: TextInputProps['onBlur'] | undefined;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string | undefined;
  /** Passed to the underlying input: what end-to-end tests and the host app address the field by. */
  testID?: string | undefined;
  /** Extra props for the underlying TextInput — keyboard handlers, ARIA state, autofill hints, a `ref`. Cannot
   *  override `value`, the accessible name or the focus handlers, which the field owns. */
  inputProps?: Record<string, unknown> | undefined;
  /** Focusable and selectable, but not editable. */
  readOnly?: boolean | undefined;
  /** Fixed text before the value ("R$", "https://"). Shown once the label floats, so it never sits under it. */
  prefix?: string | undefined;
  /** Fixed text after the value ("kg", "@empresa.com"). */
  suffix?: string | undefined;
  /** Caps the input and shows an "n/max" counter at the end of the supporting line. */
  maxLength?: number | undefined;
  /** Adds " *" to the label and `aria-required` (web); on device the name says `requiredLabel`. */
  required?: boolean | undefined;
  /** Word appended to the name of a required field on device, where there is no aria-required. Default "required". */
  requiredLabel?: string | undefined;
  /** Colour behind the outlined field's notched label. Defaults to `surface`; pass the parent's colour
   *  when the field sits on a container (a card, a dialog), or the notch shows as a patch. */
  labelBackground?: string | undefined;
  /** Rows a multiline field starts with; it grows with its content after that. Default 3. */
  numberOfLines?: number | undefined;
  /** Adds a clear (×) button while the field has a value and is editable. */
  clearable?: boolean | undefined;
  /** Name of the clear button. Default "Clear". */
  clearLabel?: string | undefined;
  autoFocus?: boolean | undefined;
  /** Autofill hint: 'email', 'name', 'tel', 'postal-code', 'one-time-code', 'current-password'… */
  autoComplete?: string | undefined;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters' | undefined;
  /** Label of the keyboard's Enter key: 'done', 'next', 'go', 'search', 'send'. */
  returnKeyType?: string | undefined;
  onSubmitEditing?: ((e: any) => void) | undefined;
  onKeyPress?: ((e: any) => void) | undefined;
  style?: object | undefined;
}

const IS_WEB = Platform.OS === 'web';
export const metrics = (t: {fontSize: number; lineHeight: number; letterSpacing?: number}) => ({fontSize: t.fontSize, lineHeight: t.lineHeight, letterSpacing: t.letterSpacing});

/** Where a field's label and value sit, from the theme's line heights: the floating label is clear of the value, the resting
 *  one is centred on it, and a notched one is centred on the outline. `inside` is a label that floats within the box.
 *  With the default scale: 24/8 padding (16/16 when not inside), label at 16, floating at 8, notched at -8. */
export function fieldLayout(bodyLarge: {lineHeight: number}, bodySmall: {lineHeight: number}, {inside, multiline = false}: {inside: boolean; multiline?: boolean | undefined}) {
  const padTop = inside ? 8 + bodySmall.lineHeight : 16;
  const padBottom = inside ? 8 : 16;
  const content = padTop + bodyLarge.lineHeight + padBottom;
  return {padTop, padBottom, floatTop: 8, notchTop: -bodySmall.lineHeight / 2,
    restTop: ((multiline ? content : Math.max(56, content)) - bodyLarge.lineHeight) / 2};
}
let fieldUid = 0;

/** `#rrggbb` + opacity → `#rrggbbaa` (or rgba() for rgb input). Shared by the field family for the M3
 *  disabled and state-layer tones, which are all "a role colour at N%". */
export function withAlpha(c: string, a: number) {
  if (typeof c !== 'string') return c;
  if (/^#[0-9a-f]{6}$/i.test(c)) return c + Math.round(a * 255).toString(16).padStart(2, '0');
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (m) { const [r, g, b] = (m[1] ?? '').split(',').map((x) => x.trim()); return `rgba(${r}, ${g}, ${b}, ${a})`; }
  return c;
}

/** The M3 text-field colour set for one state. Exported so the rest of the field family (Select,
 *  ChipInput, SearchBar…) resolves rest/hover/focus/error/disabled the same way. */
export function fieldTones(colors: any, {focused = false, hovered = false, error = false, disabled = false, outlined = false} = {}) {
  if (disabled) {
    const dim = withAlpha(colors.onSurface, 0.38);
    return {text: dim, label: dim, icon: dim, supporting: dim, placeholder: dim,
      line: outlined ? withAlpha(colors.onSurface, 0.12) : dim,
      container: withAlpha(colors.onSurface, 0.04), caret: dim};
  }
  return {
    text: colors.onSurface,
    label: error ? colors.error : focused ? colors.primary : colors.onSurfaceVariant,
    icon: colors.onSurfaceVariant,
    trailingIcon: error ? colors.error : colors.onSurfaceVariant,
    supporting: error ? colors.error : colors.onSurfaceVariant,
    placeholder: colors.onSurfaceVariant,
    line: error ? (hovered && !focused ? colors.onErrorContainer : colors.error)
      : focused ? colors.primary : hovered ? colors.onSurface : outlined ? colors.outline : colors.onSurfaceVariant,
    container: colors.surfaceContainerHighest,
    caret: error ? colors.error : colors.primary,
  };
}

/* An icon handed in without a colour takes the field's: on-surface-variant at rest, error on the
   trailing side in error, 38% when disabled. Before, a bare <Icon/> stayed full on-surface in every
   state, including disabled. An explicit `color` from the caller is left alone. */
const tint = (node: any, color: string) =>
  React.isValidElement(node) && (node.props as any).color == null && typeof node.type !== 'string'
    ? React.cloneElement(node as any, {color})
    : node;

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  box: {flexDirection: 'row', alignItems: 'center', minHeight: 56, position: 'relative'},
  fill: {position: 'absolute', top: 0, bottom: 0, start: 0, end: 0},
  inner: {flex: 1, alignSelf: 'stretch', justifyContent: 'center', position: 'relative'},
  row: {flexDirection: 'row', alignItems: 'flex-start'},
  input: {flex: 1},
  icon: {alignItems: 'center', justifyContent: 'center', minWidth: 24},
  clear: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginHorizontal: -8},
  footer: {flexDirection: 'row', gap: 16, marginTop: 4, marginHorizontal: 16},
  supporting: {flex: 1},
  counter: {fontVariant: ['tabular-nums']},
});

export function TextField({
  variant = 'filled', label, value = '', placeholder, supporting, error = false, errorText,
  disabled = false, leading, trailing, onChangeText, keyboardType, secureTextEntry, multiline,
  onFocus, onBlur, accessibilityLabel, testID, style, inputProps: extraInputProps, readOnly = false,
  prefix, suffix, maxLength, required = false, requiredLabel, labelBackground, numberOfLines = 3,
  clearable = false, clearLabel = 'Clear', autoFocus, autoComplete, autoCapitalize, returnKeyType,
  onSubmitEditing, onKeyPress,
}: TextFieldProps) {
  const theme = useTheme() as any;
  const {colors, shape} = theme;
  const face = textFace(theme);
  /* Size from the theme's type scale (value bodyLarge, supporting bodySmall), not literals, so a theme type change
     reaches every field (#234). Only the metrics: the family and weight come from `face`. */
  const bodyLarge = metrics(theme.typescale.bodyLarge);
  const bodySmall = metrics(theme.typescale.bodySmall);
  const [focused, setFocused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const inputRef = React.useRef<any>(null);
  const boxRef = React.useRef<any>(null);
  const uid = React.useMemo(() => 'tf' + ++fieldUid, []);
  const outlined = variant === 'outlined';
  const filled = !outlined;
  const notchBg = useParentBackground(boxRef, outlined && labelBackground == null, colors.surface);
  const floating = focused || value !== '';
  const hover = hovered && !disabled && !focused;
  const tone = fieldTones(colors, {focused, hovered: hover, error, disabled, outlined});
  const lineWidth = focused && !disabled ? 3 : 1;

  /* The clear button is 40dp inside a 56dp field: 4dp a side reaches 48dp and stays inside the field's own height. */
  const clearSlop = useSlop(40, 40, {x: 4, y: 4});
  const showClear = clearable && value !== '' && !disabled && !readOnly && !!onChangeText;
  const clearButton = showClear ? (
    <Pressable
      onPress={() => { onChangeText?.(''); inputRef.current?.focus?.(); }}
      accessibilityRole="button"
      accessibilityLabel={clearLabel}
      style={styles.clear}>
      {({pressed, hovered: h, focused: f}: PressState) => (<>
        <TouchTarget slop={clearSlop} />
        <StateLayer color={colors.onSurface} radius={20} pressed={pressed} hovered={h} focused={f} />
        <Icon name="cancel" size={24} color={tone.icon} />
      </>)}
    </Pressable>
  ) : null;
  const errorIcon = error && !disabled && !trailing && !showClear
    ? <Icon name="error" size={24} color={colors.error} />
    : null;
  const endAdornment = clearButton || errorIcon || trailing ? (
    <>{clearButton}{tint(trailing, tone.trailingIcon ?? tone.icon)}{errorIcon}</>
  ) : null;

  /* Vertical rhythm: filled keeps 24/8 under a floating label; outlined and label-less fields centre the
     value with 16/16, since an outlined label lives on the border, not inside the box. */
  const {padTop, padBottom, floatTop, notchTop, restTop} = fieldLayout(bodyLarge, bodySmall, {inside: filled && !!label, multiline});
  const showAffix = floating || !label;
  const affixStyle = [bodyLarge, face, {color: disabled ? tone.text : colors.onSurfaceVariant, paddingTop: padTop, paddingBottom: padBottom}];
  const footerText = error && errorText ? errorText : supporting || '';
  useAnnounce(error ? footerText : '');
  const describedBy = footerText && IS_WEB ? uid + '-sup' : undefined;

  const extraRef = extraInputProps?.ref as React.Ref<any> | undefined;
  /* The field needs the input itself (clear, a press beside the text), so a caller's `ref` is set as well, not instead. */
  const setInput = React.useMemo(() => {
    let cleanup: (() => void) | null = null;
    return (node: any) => {
      inputRef.current = node;
      if (typeof extraRef === 'function') {
        /* As React does: a ref that returned a cleanup gets that, and not a call with null. */
        if (node === null && cleanup) { cleanup(); cleanup = null; } else {
          const result: unknown = extraRef(node);
          cleanup = typeof result === 'function' ? (result as () => void) : null; // an arrow function may return the node
        }
      } else if (extraRef) (extraRef as {current: any}).current = node;
    };
  }, [extraRef]);

  const inputProps: Record<string, any> = {
    ref: setInput,
    value,
    placeholder: floating || !label ? placeholder : undefined,
    placeholderTextColor: tone.placeholder,
    cursorColor: tone.caret,
    editable: !disabled,
    /* React Native has NO label-association mechanism, so the visible label is handed to the input as
       its name, and the error rides in the name because RN publishes no aria-invalid. On the web the
       supporting line is also linked with aria-describedby; it is left out of the name there to avoid
       reading it twice. */
    accessibilityLabel: fieldName({label, accessibilityLabel, required, requiredLabel, error, errorText, supporting, web: IS_WEB}),
    'aria-describedby': describedBy,
    onChangeText,
    /* Chained, not replaced: these drive the floating label, so a caller's handler runs alongside. */
    onFocus: (e: any) => { setFocused(true); onFocus?.(e); },
    onBlur: (e: any) => { setFocused(false); onBlur?.(e); },
    keyboardType, secureTextEntry, multiline, testID, maxLength,
    autoFocus, autoComplete, autoCapitalize, returnKeyType, onSubmitEditing, onKeyPress,
    numberOfLines: multiline ? numberOfLines : undefined,
    /* The field draws its own focus indicator (3dp primary), so the browser's outline would double it.
       `focusRing` is not a react-native-web prop and does nothing; the outline is removed in the style
       below (inputFocusReset). */
    focusRing: false,
    readOnly: readOnly || undefined,
    'aria-invalid': error || undefined,
    'aria-required': required || undefined,
    style: [styles.input, bodyLarge, face, {color: tone.text, paddingTop: padTop, paddingBottom: padBottom},
      /* Rows times the theme's line height, so a larger bodyLarge keeps the same number of rows (#292). */
      multiline ? {minHeight: bodyLarge.lineHeight * numberOfLines} : null,
      IS_WEB ? ({cursor: disabled ? 'default' : 'text'} as any) : null,
      inputFocusReset(IS_WEB), inputCaret(IS_WEB, tone.caret)],
  };
  if (extraInputProps) {
    const {value: _v, accessibilityLabel: _n, onFocus: _f, onBlur: _b, ref: _r, ...extra} = extraInputProps as Record<string, any>;
    Object.assign(inputProps, extra);
  }

  /* Label geometry. Resting: centred on the first line. Floating: filled sits at the top inside
     the container; outlined sits ON the outline (its line centred on the edge) over a patch
     of the parent's colour that cuts the notch. With a leading icon the notch moves to the container's
     leading edge (16dp), as M3 draws it. */
  const notch = outlined ? {background: labelBackground ?? notchBg, start: leading ? -40 : -4} : undefined;

  const corner = shape.extraSmall;
  const containerSkin = filled
    ? {backgroundColor: disabled ? tone.container : colors.surfaceContainerHighest, borderTopLeftRadius: corner, borderTopRightRadius: corner}
    : {borderRadius: corner};

  return (
    <View style={[styles.root, style]} aria-disabled={disabled || undefined}>
      <View
        ref={boxRef}
        style={[styles.box, containerSkin,
          {paddingStart: leading ? 12 : 16, paddingEnd: endAdornment ? 12 : 16, gap: leading || endAdornment ? 16 : 0},
          multiline ? {alignItems: 'flex-start'} : null,
          IS_WEB ? ({cursor: disabled ? 'default' : 'text'} as any) : null]}
        /* Hover and click are web-only, and a View is not a Pressable: react-native-web's View forwards
           mouse and click props but drops `onHoverIn`/`onHoverOut` (only Pressable has them), so hover
           never reached the field, and `ViewProps` rejects all three under `strict`. Mouse events, spread
           as `object`, are what the DOM View actually receives. On device there is no hover, and the
           TextInput fills the height anyway.
           The whole container is the hit target, not just the 24px text line. */
        {...(IS_WEB ? {
          onMouseEnter: () => setHovered(true),
          onMouseLeave: () => setHovered(false),
          onClick: disabled ? undefined : (e: any) => { const t = e.target?.tagName; if (t !== 'INPUT' && t !== 'TEXTAREA' && !e.target?.closest?.('[role=button]')) inputRef.current?.focus?.(); },
        } : {}) as object}>
        {filled && hover ? (
          <View pointerEvents="none" style={[styles.fill, {backgroundColor: colors.onSurface, opacity: 0.08, borderTopLeftRadius: corner, borderTopRightRadius: corner}]} />
        ) : null}
        {outlined ? (
          <View pointerEvents="none" style={[styles.fill, {borderWidth: lineWidth, borderColor: tone.line, borderRadius: corner}]} />
        ) : (
          <View pointerEvents="none" style={{position: 'absolute', start: 0, end: 0, bottom: 0, height: lineWidth, backgroundColor: tone.line}} />
        )}
        {leading ? <View style={[styles.icon, multiline ? {marginTop: 16} : null]}>{tint(leading, tone.icon)}</View> : null}
        <View style={[styles.inner, multiline ? {justifyContent: 'flex-start'} : null]}>
          {label ? (
            <FieldLabel floating={floating} bodyLarge={bodyLarge} bodySmall={bodySmall} restTop={restTop} floatTop={outlined ? notchTop : floatTop}
              notch={notch} color={tone.label} face={face}>
              {label}{required ? ' *' : ''}
            </FieldLabel>
          ) : null}
          <View style={styles.row}>
            {prefix && showAffix ? <Text style={[affixStyle, {marginEnd: 2}]}>{prefix}</Text> : null}
            <TextInput {...inputProps} />
            {suffix && showAffix ? <Text style={[affixStyle, {marginStart: 2}]}>{suffix}</Text> : null}
          </View>
        </View>
        {endAdornment ? <View style={[styles.icon, {flexDirection: 'row', gap: 8}, multiline ? {marginTop: 16} : null]}>{endAdornment}</View> : null}
      </View>
      {/* The live region is mounted with the field and the text arrives later: a region that appears together with its
          content is not announced by most screen readers. It has no height while empty. The counter stays out of it, or
          every keystroke would be announced. */}
      <View style={footerText || maxLength != null ? styles.footer : null}>
        <View accessibilityLiveRegion="polite" style={styles.supporting}>
          {footerText ? <Text nativeID={uid + '-sup'} style={[bodySmall, face, {color: tone.supporting}]}>{footerText}</Text> : null}
        </View>
        {maxLength != null ? (
          <Text aria-hidden accessibilityElementsHidden style={[styles.counter, bodySmall, face, {color: tone.supporting}]}>
            {value.length}/{maxLength}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
