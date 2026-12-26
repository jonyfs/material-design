import React from 'react';
import {View, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {hintProps, useHintRef} from '../a11yProps';
import {webProps} from '../../webStyle';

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
  /** Makes the whole card one button. Hold no other control inside a pressable card: a nested Button or Chip
   *  would be a control inside a control, which a screen reader cannot reach separately. Put actions in a
   *  static card instead. */
  onPress?: () => void;
  /** Clip children to the card's radius — needed for edge-to-edge media, costs a wrapper View. */
  clip?: boolean;
  /** Edge-to-edge content above the padded children, such as a header image. Clipped to the card's corners; implies `clip`. `false` means no media. */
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

/* Style keys that lay out the card's content. On a clipped card the content sits in an inner View, so
   these move there from the outer box; everything else (size, margin, colour, radius) stays outside. */
const CONTENT_KEYS = new Set([
  'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'paddingStart', 'paddingEnd',
  'paddingHorizontal', 'paddingVertical', 'gap', 'rowGap', 'columnGap', 'alignItems', 'justifyContent',
  'flexDirection', 'flexWrap',
]);

function splitStyle(style: object | undefined) {
  const outer: Record<string, unknown> = {};
  const content: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(StyleSheet.flatten(style as never) ?? {})) (CONTENT_KEYS.has(k) ? content : outer)[k] = v;
  return {outer, content};
}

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
  const hasMedia = media != null && media !== false;
  const clipped = clip || hasMedia;
  /* Clipped, the padding (and any content layout from `style`) moves inside the clip so the clip meets the card's edges. */
  const split = clipped ? splitStyle(style) : null;
  const box = [clipped ? null : styles.base, {borderRadius: radius}, skin, split ? split.outer : style];
  /* `false`, `null` and `''` children render nothing, so they must not leave an empty padded band. */
  const hasChildren = React.Children.toArray(children).some((c) => c !== '');
  /* The border sits outside the clip, so the clip's corners are tighter by the resolved border width (the
     outlined hairline, or whatever `style` sets) to meet it. */
  const resolved = (clipped ? StyleSheet.flatten(box as never) : {}) as {borderRadius?: number; borderWidth?: number};
  const innerRadius = Math.max(0, (resolved.borderRadius ?? radius) - (resolved.borderWidth ?? 0));
  /* M3 lifts an interactive card on hover: elevated from level 1 to 2, filled and outlined from 0 to 1. Hover
     only arrives under react-native-web, so on device the card keeps its resting elevation. */
  const hoverLift = variant === 'elevated' ? elevation.level2 : elevation.level1;

  const body = clipped ? (
    <View style={{borderRadius: innerRadius, overflow: 'hidden'}}>
      {hasMedia ? media : null}
      {hasChildren ? <View style={[styles.base, split?.content]}>{children}</View> : null}
    </View>
  ) : (
    children
  );

  if (!onPress) {
    /* A name needs a role: on the web a plain div cannot carry `aria-label`, so screen readers skipped it. Not `accessible`:
       on iOS that would make the card one element and hide the controls inside it. */
    const named = accessibilityLabel || rest['aria-label'];
    /* `role` wins over `accessibilityRole`, so the group role stays off when an untyped caller passed one. A `role`
       passed that way already wins, by the spread order. */
    const group = named && !(rest as {accessibilityRole?: unknown}).accessibilityRole;
    return (
      <View ref={hintRef} {...(group ? webProps({role: 'group'}) : null)} accessibilityLabel={accessibilityLabel} {...hint} {...rest} style={box}>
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
      /* M3 keeps the resting elevation while pressed (the skin already carries level 1), so a press drops the hover
         lift; the state layer carries the press. */
      style={({hovered, pressed}: PressState) => [box, hovered && !pressed ? hoverLift : null]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          {body}
          {/* After the body, so opaque media cannot hide it; it takes no pointer events. */}
          <StateLayer color={colors.onSurface} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
        </>
      )}
    </Pressable>
  );
}
