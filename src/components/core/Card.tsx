import React from 'react';
import {View, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {hintProps, useHintRef} from '../a11yProps';

/**
 * Surface container for related content. Three variants, as M3 defines them: `elevated` (shadow, low
 * container), `filled` (highest container, no shadow), `outlined` (surface plus a hairline).
 *
 * Two React Native specifics:
 *
 *   · Elevation needs both shapes of the same idea. iOS reads `shadow*`, Android reads `elevation`,
 *     and a card setting only one is silently flat on the other platform — which is why this spreads
 *     an `elevation.levelN` token rather than writing shadow values inline.
 *   · Shadow and clipping cannot share a View. On iOS `overflow: 'hidden'` cancels `shadow*`
 *     outright, so a card that clips its media loses its elevation. When `clip` is set the card
 *     renders as two Views: the outer carries the shadow, the inner does the clipping.
 *
 * The 16dp padding belongs to the content, not to the clip. A clipped card puts the clipping View
 * flush with the card's edges and pads the content inside it, so `media` (a header image) runs edge
 * to edge and its corners follow the card's, while the copy below it keeps its 16dp inset.
 */
export interface CardProps {
  variant?: 'elevated' | 'filled' | 'outlined';
  onPress?: () => void;
  /** Clip children to the card's radius — needed for edge-to-edge media, costs a wrapper View. */
  clip?: boolean;
  /** Edge-to-edge content above the padded children, such as a header image. Clipped to the card's corners; implies `clip`. */
  media?: React.ReactNode;
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the card does. Reaches the pressable and the static view; the web gets `aria-description`. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
  children?: React.ReactNode;
}

/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Optional, because on device they never arrive. */
type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};

const styles = StyleSheet.create({
  base: {padding: 16},
});

export function Card({variant = 'elevated', onPress, clip = false, media, accessibilityLabel, accessibilityHint, 'aria-description': ariaDescription, style, children, ...rest}: CardProps) {
  const {colors, shape, elevation} = useTheme();
  const radius = shape.medium;

  const skin =
    variant === 'filled'
      ? {backgroundColor: colors.surfaceContainerHighest}
      : variant === 'outlined'
      ? {backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant}
      : {backgroundColor: colors.surfaceContainerLow, ...elevation.level1};

  const hintText = accessibilityHint || ariaDescription;
  const hint = hintProps(hintText);
  const hintRef = useHintRef(hintText);
  const clipped = clip || media != null;
  /* Clipped, the padding moves inside the clip so the clip meets the card's edges. */
  const box = [clipped ? null : styles.base, {borderRadius: radius}, skin, style];
  /* The outlined border sits outside the clip, so the clip's corners are 1dp tighter to meet it. */
  const innerRadius = variant === 'outlined' ? radius - 1 : radius;

  const body = clipped ? (
    <View style={{borderRadius: innerRadius, overflow: 'hidden'}}>
      {media}
      {children != null ? <View style={styles.base}>{children}</View> : null}
    </View>
  ) : (
    children
  );

  if (!onPress) {
    return (
      <View ref={hintRef} accessibilityLabel={accessibilityLabel} {...hint} {...rest} style={box}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      ref={hintRef}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || rest['aria-label']}
      {...hint}
      {...rest}
      style={({pressed}) => [
        ...box,
        variant === 'elevated' ? (pressed ? elevation.level0 : elevation.level1) : null,
      ]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          <StateLayer color={colors.onSurface} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
          {body}
        </>
      )}
    </Pressable>
  );
}
