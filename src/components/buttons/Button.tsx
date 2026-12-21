import React from 'react';
import {Pressable, Text, View, StyleSheet} from '../../rn';
import type {TextStyle, ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {isDev} from '../../isDev.js';
import {textFace} from '../../theme/typeface.js';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useMinTarget} from '../TouchTarget';
import {slopFor, capSlop} from '../targetSlop';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {outlineStyles} from '../outlineTone.js';
import {missingName} from './accessibleName.js';
import {BUTTON_SIZES} from './buttonSizes';

/**
 * Common button, in ascending emphasis: text, outlined, elevated, tonal, filled.
 *
 * Four things differ from the web build, all of them React Native constraints rather than choices:
 *
 *   · The state layer is an overlay View, not a `::before` — RN has no pseudo-elements. It carries
 *     its own radius so the button does NOT need `overflow: 'hidden'` to clip it, which matters
 *     because on iOS `overflow: 'hidden'` and `shadow*` on the same View cancel out and the
 *     elevated variant loses its elevation entirely.
 *   · Disabled uses a separate 12%-opacity container layer rather than fading the whole button.
 *     Fading the root would multiply with the content's own 38%, landing at 4.5% — effectively
 *     invisible. The two opacities are siblings, not nested.
 *   · Hover exists only under react-native-web. On device `hovered` never fires, so nothing may
 *     depend on it for meaning.
 *   · The icon is tinted by cloning, because RN has no colour inheritance: an Icon inside a filled
 *     button would otherwise keep its default `onSurfaceVariant` against the primary container.
 *
 * The M3 Expressive sizes are here (xs/s/m/l/xl). `s` is the 40dp baseline; `l` and `xl` are for a
 * single hero control, not for rows of buttons.
 */
export interface ButtonProps {
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text';
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** Content alignment. `start` is for full-width rows where marks must form a column — an OAuth
   *  stack, a settings row. Centre is the default because a button sized to its content has nothing
   *  to align against. */
  align?: 'center' | 'start';
  disabled?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  onPress?: (() => void) | undefined;
  accessibilityLabel?: string;
  /** Ref to the pressable (a DOM node on the web), for example `Dialog.initialFocusRef`. Forwarded as a prop, as React 19 does. */
  ref?: React.Ref<any>;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  /** Minimum extended touch target in dp. Defaults to `48 × clamp(fontScale, 1, 2)`; the layout does not change. */
  minTarget?: number;
  /** Caps how far the extended target may reach past each side, in dp, so it never covers a close neighbour's target. */
  maxSlop?: {top?: number; bottom?: number};
  style?: object;
  children?: React.ReactNode;
}

/* Vertical slop to reach the 48dp touch minimum. M3 draws xs at 32dp and s at 40dp — both are correct
   as VISUAL sizes and both are under the minimum as TARGETS, which is the pairing the spec expects a
   component to resolve with an extended target rather than by growing the button. Chip and
   SegmentedButton already did this; Button did not, so the library's most-used control was the one
   still missing presses near its edge. Vertical only: buttons sit in rows, and horizontal slop would
   overlap the neighbour and steal its presses. On the web `hitSlop` is ignored, so `TouchTarget` draws
   the same reach as an invisible absolute child (no layout change). */
/* The maths lives in `targetSlop.ts`, shared with Chip. */

/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Optional, because on device they never arrive. */
type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
/* The icon node is cloned with `color` and `size`, so it is read as an element that takes both. */
type IconElement = React.ReactElement<{color?: string; size?: number}>;

const styles = StyleSheet.create({
  /* `maxWidth: '100%'` + `minWidth: 0`: a button sized to its content must never outgrow its
     container, or a long label overflows into the neighbouring column and gets clipped. */
  root: {alignItems: 'center', justifyContent: 'center', flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%', minWidth: 0},
  content: {flexDirection: 'row', alignItems: 'center', flexShrink: 1, minWidth: 0},
  /* Cast because `whiteSpace` is CSS, not an RN style key, so `TextStyle` rejects it. It stays: RN
     ignores it and the web shim needs it (see the note on the label below). */
  label: {textAlign: 'center', flexShrink: 1, minWidth: 0} as TextStyle,
});

const CORNERS = [
  'borderRadius', 'borderTopStartRadius', 'borderTopEndRadius', 'borderBottomStartRadius', 'borderBottomEndRadius',
  'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
] as const;
/* A caller may square some corners through `style` (SplitButton does). The layers drawn over the container carry their
   own radius, so they take the same overrides, or a rounded tint would sit on a squared corner. */
function cornersOf(style: object | undefined): ViewStyle {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
  return Object.fromEntries(CORNERS.filter((k) => flat[k] !== undefined).map((k) => [k, flat[k]])) as ViewStyle;
}

export function Button({
  variant = 'filled', size = 's', align = 'center', disabled = false, icon, trailingIcon,
  onPress, accessibilityLabel, minTarget, maxSlop, style, children, ...rest
}: ButtonProps) {
  const theme = useTheme();
  const {colors, shape, elevation, state} = theme;
  /* An icon-only button with no name is an unlabelled button. Types cannot require it (a migrating call site may
     pass `aria-label`), so say so in development, once per mount. From an effect, not the render body: a render
     React discards, or StrictMode's second one, must not print. An empty-string child is no name either. */
  const warned = React.useRef(false);
  const unnamed = missingName({label: accessibilityLabel, ariaLabel: rest['aria-label'], children});
  React.useEffect(() => {
    if (warned.current || !unnamed || !isDev()) return;
    warned.current = true;
    console.warn('Button: pass accessibilityLabel (or children); an icon-only button has no accessible name.');
  }, [unnamed]);
  const s = BUTTON_SIZES[size] || BUTTON_SIZES.s;
  const radius = shape.full;
  const corners = cornersOf(style);
  const minT = useMinTarget(minTarget);
  const slop = capSlop(slopFor(s.height, minT), maxSlop ?? {});

  /* Declared rather than inferred: only some variants carry `border` or `shadow`, and the inferred
     union of five literals does not let `skin.border` be read on the ones that lack it. */
  type Skin = {container: string; content: string; border?: string; shadow?: typeof elevation.level1};
  const skins: Record<NonNullable<ButtonProps['variant']>, Skin> = {
    filled: {container: colors.primary, content: colors.onPrimary},
    tonal: {container: colors.secondaryContainer, content: colors.onSecondaryContainer},
    elevated: {container: colors.surfaceContainerLow, content: colors.primary, shadow: elevation.level1},
    outlined: {container: 'transparent', content: colors.primary, border: colors.outline},
    text: {container: 'transparent', content: colors.primary},
  };
  const skin = skins[variant] || skins.filled;
  /* M3 lifts a button on hover: elevated from level 1 to 2, filled and tonal from 0 to 1; outlined and text have no
     hover elevation. Hover only arrives under react-native-web, so on device the button keeps its resting elevation. */
  const hoverLift = variant === 'elevated' ? elevation.level2 : variant === 'filled' || variant === 'tonal' ? elevation.level1 : null;
  const hasContainer = skin.container !== 'transparent';

  /* Disabled colours are the on-surface role at fixed opacities rather than a grey, so they stay
     correct across all 100 themes and both modes. RN has no colour-mix(), so the opacity goes on a
     layer — a sibling of the content, never an ancestor of it. */
  /* `color` respects an explicitly-set one, exactly as `size` already did. Tinting exists because RN
     has no colour inheritance, so an untinted Icon inside a filled button keeps its default
     `onSurfaceVariant` against the primary container — but overriding unconditionally clobbers a
     caller that MEANT a colour. A monogram passed as `icon` with `color: secondaryContainer` came out
     `primary`, putting `#1D192B` text on `#6750A4` at 2.66:1, and the loss looked like a bug in the
     shape component because that is where the prop was written. `??` and not `||`: a caller may
     legitimately pass a falsy-but-meaningful value, and this is the same asymmetry that made `size`
     safe here for the whole session while `color` was not. */
  const tint = (node: React.ReactNode) =>
    React.isValidElement(node)
      ? React.cloneElement(node as IconElement, {
          /* Disabled wins over a caller colour: M3 disables content as on-surface at 38% (#210), as IconButton does. */
          color: disabled ? colors.onSurface : (node as IconElement).props.color ?? skin.content,
          size: (node as IconElement).props.size ?? s.icon,
        })
      : node;

  const outline = skin.border
    ? outlineStyles({disabled, border: skin.border, radius, onSurface: colors.onSurface, disabledContainer: state.disabledContainer})
    : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      /* `aria-label` is the web idiom and `accessibilityLabel` the RN one. Accepting both is what
         lets a web-era call site keep its accessible name through the migration instead of losing it
         silently — for an icon-only control that label is the only name it has. */
      accessibilityLabel={accessibilityLabel || rest['aria-label']}
      accessibilityState={{disabled}}
      {...webProps(webAria({disabled: disabled || undefined}))}
      hitSlop={disabled ? undefined : slop}
      {...rest}
      style={({hovered, pressed}: PressState) => [
        styles.root,
        {
          minHeight: s.height,
          paddingHorizontal: s.paddingHorizontal,
          paddingVertical: 4, // breathing room once a long label wraps to a second line
          borderRadius: radius,
          backgroundColor: disabled ? 'transparent' : skin.container,
        },
        outline ? outline.root : null,
        /* M3 keeps the resting elevation while pressed; the state layer carries the press. */
        skin.shadow && !disabled ? skin.shadow : null,
        /* After the resting shadow so it wins; a press drops it back to rest, and a disabled button never lifts. */
        hoverLift && !disabled && hovered && !pressed ? hoverLift : null,
        /* Alignment belongs to the component, not to each caller. `styles.root` hard-codes
           `justifyContent: 'center'`, and because that is a base style no `style` prop could reliably
           override it through the template's CSS-string attribute: `justify-content` was mapped onto
           `alignContent`, and the `place-content` shorthand arrived with its values transposed. Four
           templates were on their way to hand-rolling an outlined button to get a left-aligned OAuth
           row — losing the state layer, the 48dp slop and the size scale with it. One prop here is
           the fix; a re-derived button in every template is a drift source. */
        align === 'start' ? {justifyContent: 'flex-start'} : null,
        style,
      ]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          {disabled && hasContainer ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {backgroundColor: colors.onSurface, opacity: state.disabledContainer, borderRadius: radius},
                corners,
              ]}
            />
          ) : null}
          {outline?.layer ? <View pointerEvents="none" style={[outline.layer, corners]} /> : null}
          {!disabled ? <TouchTarget slop={slop} border={outline?.width ?? 0} /> : null}
          {!disabled ? (
            <StateLayer color={skin.content} radius={radius} pressed={pressed} hovered={hovered} focused={focused} style={corners} />
          ) : null}
          <View style={[styles.content, {gap: s.gap, opacity: disabled ? state.disabledContent : 1}]}>
            {tint(icon)}
            {children ? (
              /* No `numberOfLines` clamp — the fourth instance of this defect after `NavigationBar`,
                 `ShortNavigationBar` and `SegmentedButton`, and the one whose stated exclusion was
                 wrong. The reasoning was "children are arbitrary strings, so the clamp earns its
                 place"; the label is `flexShrink: 0`, so the box can never be compressed below
                 content width and the ellipsis can therefore ONLY fire spuriously. Measured
                 160.01 / 160.01 on a button with 206px of free room, rendering "Continuar com
                 Goog…" in the raster while the live DOM read clean. A clamp on an unshrinkable box
                 is not protection, it is a rounding error waiting for a different font.

                 Removing it alone was not enough: the box is `flexShrink: 0` at exactly content
                 width, so the text became wrappable instead of truncatable and a wider fallback
                 metric broke "Continuar com Google" onto two lines while its siblings stayed on one.
                 `whiteSpace: nowrap` on the label pins the line count without reintroducing the
                 ellipsis pair — a single-line control should be single-line by declaration, not by
                 luck of measurement. RN ignores the property; the web shim is where it matters.

                 REVISED: nowrap plus an unshrinkable label made a long label ("Continue with your
                 organisation account") overflow the button on a 360dp screen and get clipped by the
                 parent. The root is content-sized (`alignSelf: flex-start`) so the label only
                 shrinks when the container is genuinely narrower than the text; then it wraps
                 inside the pill and the pill grows (`minHeight`, not `height`). Nothing is cut. */
              <Text
                style={[styles.label, textFace(theme), theme.typescale[s.label], {color: disabled ? colors.onSurface : skin.content}]}>
                {children}
              </Text>
            ) : null}
            {tint(trailingIcon)}
          </View>
        </>
      )}
    </Pressable>
  );
}
