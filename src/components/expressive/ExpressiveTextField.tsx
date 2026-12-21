import React from 'react';
import {View, Text, TextInput, StyleSheet, Platform, useParentBackground} from '../../rn';
import {inputFocusReset, inputCaret} from '../core/focusReset.js';
import {useTheme} from '../../theme/ThemeProvider';
import {fieldLayout, fieldTones, metrics, withAlpha} from '../forms/TextField';
import {useAnnounce} from '../navigation/useAnnounce';

/**
 * Expressive text field — the rounded, tonal treatment (M3 Expressive's roundedShape + tonalColors),
 * with the reworked label positions that replaced the deprecated "attached" API.
 *
 *   labelPosition: 'above'  — label sits outside and above (best for dense forms and screen readers)
 *                  'inside' — floats within the box (the familiar filled behaviour)
 *                  'cutout' — notches the outline (outlined behaviour, any variant)
 *
 * shape 'rounded' (default) wears the large radius; tone 'tonal' takes a container colour so the
 * field reads as filled. Same seam TextInput as the baseline TextField.
 */
export interface ExpressiveTextFieldProps {
  label?: string;
  value?: string;
  placeholder?: string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  shape?: 'rounded' | 'boxy';
  tone?: 'tonal' | 'plain';
  labelPosition?: 'above' | 'inside' | 'cutout';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string;
  /** Colour behind the cutout label's notch; defaults to `surface`. */
  labelBackground?: string;
  required?: boolean;
  style?: object;
}

const IS_WEB = Platform.OS === 'web';
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const LABEL_MOTION = `top 150ms ${EASE}, font-size 150ms ${EASE}, line-height 150ms ${EASE}, color 150ms linear`;

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  box: {flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 16, gap: 12, position: 'relative'},
  fill: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  input: {flex: 1},
  supporting: {marginTop: 4, marginHorizontal: 16},
});

export function ExpressiveTextField({
  label, value = '', placeholder, supporting, error = false, errorText, disabled = false,
  shape: shapeVariant = 'rounded', tone = 'tonal', labelPosition = 'inside',
  leading, trailing, onChangeText, accessibilityLabel, labelBackground, required = false, style,
}: ExpressiveTextFieldProps) {
  const {colors, shape, motion, typescale} = useTheme() as any;
  const bodyLarge = metrics(typescale.bodyLarge);
  const bodySmall = metrics(typescale.bodySmall);
  const [focused, setFocused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const inputRef = React.useRef<any>(null);
  const boxRef = React.useRef<any>(null);
  const floating = focused || value !== '' || labelPosition === 'above';
  const hover = hovered && !disabled && !focused;
  const t = fieldTones(colors, {focused, hovered: hover, error, disabled, outlined: labelPosition === 'cutout'});
  const active = t.label;
  const cutout = labelPosition === 'cutout';
  const {padTop, padBottom, floatTop, notchTop, restTop} = fieldLayout(bodyLarge, bodySmall, {inside: labelPosition === 'inside' && !!label});
  useAnnounce(error ? errorText || supporting || '' : '');
  const notchBg = useParentBackground(boxRef, cutout && labelBackground == null, colors.surface);

  const radius = shapeVariant === 'rounded' ? shape.large : shape.extraSmall;
  const boxSkin = cutout
    ? {borderRadius: radius, backgroundColor: 'transparent'}
    /* Disabled tonal/plain fields take the M3 disabled container (on-surface 4%), not a faded tint. */
    : disabled
    ? {backgroundColor: withAlpha(colors.onSurface, 0.04), borderRadius: radius}
    : tone === 'tonal'
    ? {backgroundColor: colors.secondaryContainer, borderRadius: radius}
    : {backgroundColor: colors.surfaceContainerHighest, borderRadius: radius};
  /* Focus used to show only as a label colour change — on the 'above' variant, which keeps its label
     outside, a focused tonal field looked exactly like a resting one. The ring is an overlay so it does
     not shift the value: cutout keeps M3's 1→3dp outline; tonal/plain fields, which have no resting
     stroke, get 2dp on focus and on error. */
  const stroke = cutout
    ? {borderWidth: focused ? 3 : 1, borderColor: t.line}
    : (focused || error) && !disabled
    ? {borderWidth: 2, borderColor: error ? colors.error : colors.primary}
    : null;
  const motionStyle = IS_WEB && !motion?.reduced ? ({transition: LABEL_MOTION} as any) : null;

  return (
    <View style={[styles.root, style]} aria-disabled={disabled || undefined}>
      {labelPosition === 'above' && label ? (
        <Text style={[typescale.labelLarge, {marginBottom: 4, marginHorizontal: 4, color: t.label}]}>
          {label}{required ? ' *' : ''}
        </Text>
      ) : null}
      <View
        ref={boxRef}
        style={[styles.box, boxSkin]}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        {...(IS_WEB && !disabled ? {onClick: (e: any) => { if (e.target?.tagName !== 'INPUT') inputRef.current?.focus?.(); }} : {})}>
        {hover && !cutout ? <View pointerEvents="none" style={[styles.fill, {backgroundColor: colors.onSurface, opacity: 0.08, borderRadius: radius}]} /> : null}
        {stroke ? <View pointerEvents="none" style={[styles.fill, stroke, {borderRadius: radius}]} /> : null}
        {leading}
        <View style={{flex: 1, alignSelf: 'stretch', justifyContent: 'center', position: 'relative'}}>
          {labelPosition !== 'above' && label ? (
            /* Always absolute: in flow, a floating label pushed the value down 18px the moment the field
               was entered. Cutout notches into the outline like the outlined TextField. */
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              numberOfLines={1}
              style={[{position: 'absolute', start: 0, end: 0, pointerEvents: 'none', zIndex: 1},
                floating
                  ? cutout
                    ? {...bodySmall, top: notchTop, color: active, start: -4, end: undefined, maxWidth: '100%', paddingHorizontal: 4, backgroundColor: labelBackground ?? notchBg}
                    : {...bodySmall, top: floatTop, color: active}
                  : {...bodyLarge, top: restTop, color: disabled ? t.label : error ? colors.error : colors.onSurfaceVariant},
                motionStyle]}>
              {label}{required ? ' *' : ''}
            </Text>
          ) : null}
          <TextInput
            ref={inputRef}
            focusRing={false}
            cursorColor={t.caret}
            aria-invalid={error || undefined}
            aria-required={required || undefined}
            value={value}
            placeholder={floating || !label ? placeholder : undefined}
            placeholderTextColor={t.placeholder}
            editable={!disabled}
            /* RN has no label-association mechanism, so the visible label must be handed to the input
               directly or the field announces as an unnamed edit box. */
            /* RN has no aria-invalid, so the error rides in the name — see TextField. */
            accessibilityLabel={error && (errorText || supporting)
              ? `${accessibilityLabel ?? label}, ${errorText || supporting}`
              : accessibilityLabel ?? label}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[styles.input, bodyLarge, {color: t.text, paddingTop: padTop, paddingBottom: padBottom}, inputFocusReset(Platform.OS === 'web'), inputCaret(Platform.OS === 'web', t.caret)]}
          />
        </View>
        {trailing}
      </View>
      {/* The live region is mounted with the field and the text arrives later: a region that appears together with
          its content is not announced by most screen readers. iOS has no live regions: useAnnounce speaks the error there. */}
      <View accessibilityLiveRegion="polite">
        {error && errorText ? (
          <Text style={[styles.supporting, bodySmall, {color: t.supporting}]}>{errorText}</Text>
        ) : supporting ? (
          <Text style={[styles.supporting, bodySmall, {color: t.supporting}]}>{supporting}</Text>
        ) : null}
      </View>
    </View>
  );
}
