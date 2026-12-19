import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {Pressable, Text, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {textFace} from '../../theme/typeface.js';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {isDev} from '../../isDev.js';
import {missingName} from '../buttons/accessibleName.js';

/**
 * Toggle button — selection carried by SHAPE as much as by colour (M3 Expressive): unselected it
 * wears the full radius, selected it morphs to the medium radius. The shape change is the point —
 * it is legible without relying on colour, which is why it survives greyscale and colour-blindness.
 *
 * The radius change animates through a spring on device; here it is applied directly, and the value
 * is a real number (RN needs numeric radii). Variants and the Expressive size scale mirror Button.
 */
export interface ToggleButtonProps {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  variant?: 'filled' | 'elevated' | 'tonal' | 'outlined';
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  disabled?: boolean;
  onChange?: (selected: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

const SIZES = {
  xs: {height: 32, paddingHorizontal: 12, fontSize: 14},
  s: {height: 40, paddingHorizontal: 16, fontSize: 14},
  m: {height: 56, paddingHorizontal: 24, fontSize: 16},
  l: {height: 96, paddingHorizontal: 48, fontSize: 24},
  xl: {height: 136, paddingHorizontal: 64, fontSize: 32},
};

const styles = StyleSheet.create({
  root: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start'},
  label: {fontWeight: '500'},
});

export function ToggleButton({
  children, icon, selected = false, variant = 'filled', size = 'm', disabled = false,
  onChange, accessibilityLabel, style,
}: ToggleButtonProps) {
  const theme = useTheme();
  const {colors, shape} = theme;
  const s = SIZES[size] || SIZES.m;
  // full radius off, medium on — the shape-as-state signal
  const radius = selected ? shape.medium : shape.full;
  /* xs 32dp and s 40dp are visual sizes: reach 48dp vertically, as Button does; horizontal reach would steal a neighbour in a row. */
  const slop = useSlop(48, s.height);

  /* An icon-only toggle takes its name from accessibilityLabel alone. Warn once per mount in development, from an
     effect so a discarded or StrictMode render does not print, as Button does. */
  const warned = React.useRef(false);
  const unnamed = missingName({label: accessibilityLabel, children});
  React.useEffect(() => {
    if (warned.current || !unnamed || !isDev()) return;
    warned.current = true;
    console.warn('ToggleButton: pass accessibilityLabel (or a text label); an icon-only toggle has no accessible name.');
  }, [unnamed]);

  type Skin = {c: string; t: string; border?: string};
  const skins: Record<NonNullable<ToggleButtonProps['variant']>, Skin> = {
    filled: selected ? {c: colors.primary, t: colors.onPrimary} : {c: colors.surfaceContainer, t: colors.onSurfaceVariant},
    elevated: selected ? {c: colors.primary, t: colors.onPrimary} : {c: colors.surfaceContainerLow, t: colors.onSurfaceVariant},
    tonal: selected ? {c: colors.secondary, t: colors.onSecondary} : {c: colors.secondaryContainer, t: colors.onSecondaryContainer},
    outlined: selected ? {c: colors.inverseSurface, t: colors.inverseOnSurface} : {c: 'transparent', t: colors.onSurfaceVariant, border: colors.outline},
  };
  const skin = skins[variant] ?? skins.filled;

  /* The icon is tinted by cloning, the same way Button does it. RN has no colour inheritance, so an Icon
     passed in as a prop keeps its own default — `onSurfaceVariant` — no matter what the button is filled
     with. The label was already getting `skin.t` while the icon beside it was not, which is how a tonal
     toggle ended up with a #49454f glyph on a #625b71 container: 1.45:1, the icon effectively gone while
     its label read normally. */
  const tintedIcon = React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<any>, {
        color: (icon as React.ReactElement<any>).props.color ?? skin.t,
        size: (icon as React.ReactElement<any>).props.size ?? 20,
      })
    : icon;

  const box = [
    styles.root,
    {height: s.height, paddingHorizontal: s.paddingHorizontal, borderRadius: radius, backgroundColor: skin.c},
    skin.border ? {borderWidth: 1, borderColor: skin.border} : null,
    disabled ? {opacity: 0.38} : null,
    style,
  ];
  /* The touch target is placed inside the border, so its inset reads the resolved border width (the outline, or one
     set on `style`), as Button reads its outline width; a hard-coded 1 left a thicker outline short of 48dp. */
  const border = (StyleSheet.flatten(box as never) as {borderWidth?: number}).borderWidth ?? 0;

  return (
    <Pressable
      onPress={() => onChange?.(!selected)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{selected, disabled}}
      {...webProps(webAria({pressed: selected, disabled: disabled || undefined}))}
      accessibilityLabel={accessibilityLabel}
      hitSlop={disabled ? undefined : slop}
      style={box}>
      {({pressed, hovered, focused}: {pressed: boolean; hovered?: boolean; focused?: boolean}) => (
        <>
          {!disabled ? <TouchTarget slop={slop} border={border} /> : null}
          <StateLayer color={skin.t} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
          {tintedIcon}
          {children ? <Text style={[styles.label, textFace(theme), {fontSize: s.fontSize, color: skin.t}]}>{children}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

export const ElevatedToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="elevated" />;
export const TonalToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="tonal" />;
export const OutlinedToggleButton = (p: ToggleButtonProps) => <ToggleButton {...p} variant="outlined" />;
