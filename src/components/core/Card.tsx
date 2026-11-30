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
 */
export interface CardProps {
  variant?: 'elevated' | 'filled' | 'outlined';
  onPress?: () => void;
  /** Clip children to the card's radius — needed for edge-to-edge media, costs a wrapper View. */
  clip?: boolean;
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

export function Card({variant = 'elevated', onPress, clip = false, accessibilityLabel, accessibilityHint, 'aria-description': ariaDescription, style, children, ...rest}: CardProps) {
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
  const box = [styles.base, {borderRadius: radius}, skin, style];

  const body = clip ? (
    <View style={{borderRadius: radius, overflow: 'hidden'}}>{children}</View>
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
