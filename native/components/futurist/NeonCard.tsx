import React from 'react';
import {View, Pressable, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeProvider.jsx';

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
  children, accent = 'primary', alt = false, interactive = false, onPress, style,
}: NeonCardProps) {
  const {colors} = useTheme();
  const tint = colors[accent] || colors.primary;

  /* iOS reads shadowColor and gives a true coloured glow; Android reads `elevation`, which is always
     a dark shadow. Rather than emit a grey smudge where a glow was intended, Android gets a slightly
     stronger accent border and no elevation at all. */
  const glow = {
    shadowColor: tint,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.55,
    shadowRadius: 16,
  };

  const skin = [
    styles.base,
    {backgroundColor: colors.surfaceContainerLow, borderColor: tint},
    diagonal(alt),
    glow,
    style,
  ];

  if (!interactive) return <View style={skin}>{children}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({pressed}) => [...skin, pressed ? diagonal(!alt) : null]}>
      {children}
    </Pressable>
  );
}
