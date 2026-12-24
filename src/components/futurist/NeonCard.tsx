import React from 'react';
import {View, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {neonState} from './neon-skin.js';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Card with asymmetric corners and glow in its own accent colour.
 *
 * The glow is what separates this from a card with a coloured shadow: because the shadow takes the
 * element's accent rather than black, the card reads as EMITTING light.
 *
 * Two React Native limits worth stating plainly rather than faking:
 *
 *   · **Android has no coloured shadow.** `elevation` renders a fixed dark shadow and ignores
 *     `shadowColor` below API 28; above it, support is inconsistent. The glow is therefore an iOS-and-
 *     web effect, and on Android the card falls back to a 1px accent border — which reads as
 *     "outlined in the accent" rather than "lit", an honest substitute instead of a broken one.
 *   · **The gradient hairline is gone.** It needed `mask-composite`, which RN has no equivalent for.
 *     A solid accent border in its place.
 *
 * Pressing swaps the diagonal — the long corners trade places — which is the shape-as-state idea from
 * Expressive pushed past the baseline shape scale.
 *
 * Never put glow on text. Glow the container; let the text sit on it.
 */
export interface NeonCardProps {
  children?: React.ReactNode;
  accent?: 'primary' | 'secondary' | 'tertiary';
  /** Mirror the diagonal — long corners on the other pair. */
  alt?: boolean;
  /** Render as a pressable, with a press that swaps the diagonal. */
  interactive?: boolean;
  onPress?: () => void;
  /** Name of the interactive card. Needed when its content has no text (an icon-only card). */
  accessibilityLabel?: string;
  /** Interactive only: the card takes no press and is announced as disabled. */
  disabled?: boolean;
  style?: object;
}

const styles = StyleSheet.create({
  base: {paddingVertical: 20, paddingHorizontal: 24, borderWidth: 1},
});

const diagonal = (alt: boolean) =>
  alt
    ? {borderTopLeftRadius: 8, borderTopRightRadius: 28, borderBottomRightRadius: 8, borderBottomLeftRadius: 28}
    : {borderTopLeftRadius: 28, borderTopRightRadius: 8, borderBottomRightRadius: 28, borderBottomLeftRadius: 8};

export function NeonCard({
  children, accent = 'primary', alt = false, interactive = false, onPress, accessibilityLabel, disabled = false, style,
}: NeonCardProps) {
  const {colors} = useTheme();
  const tint = colors[accent] || colors.primary;

  /* iOS and the web read shadowColor and give a true coloured glow. Android draws shadows only from
     `elevation`, which is never set here, so it shows no glow and the 1px accent border (the same on
     every platform) carries the edge: no grey smudge where a glow was intended. */
  /* A disabled interactive card is drawn at the M3 38% disabled opacity and stops glowing. */
  const {opacity, shadowOpacity} = neonState({interactive, disabled});
  const glow = {
    shadowColor: tint,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity,
    shadowRadius: 16,
  };

  const skin = [
    styles.base,
    {backgroundColor: colors.surfaceContainerLow, borderColor: tint},
    diagonal(alt),
    glow,
    {opacity},
    style,
  ];

  if (!interactive) return <View style={skin}>{children}</View>;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{disabled}}
      style={({pressed}) => [...skin, pressed ? diagonal(!alt) : null]}>
      {({pressed, hovered, focused}: PressState) => (<>
        <StateLayer color={colors.onSurface} corners={diagonal(pressed ? !alt : alt)} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
        {children}
      </>)}
    </Pressable>
  );
}
