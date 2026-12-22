import React from 'react';
import {Animated, Pressable, Text, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {isDev} from '../../isDev.js';
import {textFace} from '../../theme/typeface.js';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';
import {useOverlayMotion} from '../useOverlayMotion';
import {useFabTravel} from './useFabTravel';

/**
 * Floating action button — the one most important action on a screen.
 *
 * Positioning is the React Native concern. There is no `position: fixed`, so a FAB cannot be pinned
 * to the viewport: it is `position: 'absolute'` inside a container that fills the screen, and it must
 * sit OUTSIDE any ScrollView or it scrolls away with the content. Offset it by the safe-area inset
 * rather than a fixed bottom value, or it lands under the home indicator.
 *
 * No `overflow: 'hidden'` — the FAB is the component that most depends on its shadow, and on iOS
 * `overflow: 'hidden'` on the same View cancels `shadow*` outright.
 *
 * `expanded={false}` collapses an extended FAB to its icon, for example while the content scrolls. The width changes in one
 * step, never frame by frame: the label fades out first and fades in after, sliding a little from the icon, and the icon
 * travels to its new place meanwhile, whichever edge the FAB is pinned to. Reduced motion keeps the fade and drops both
 * movements. The accessible name is the same in both states.
 */
export interface FabProps {
  /** The pressable element, for example to give it focus. */
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  variant?: 'surface' | 'primary' | 'secondary' | 'tertiary';
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  label?: string;
  /** Whether an extended FAB shows its label. It needs both `label` and `icon` to collapse. Defaults to true. */
  expanded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

const SIZES = {small: 40, medium: 56, large: 96};
const RADII: Record<NonNullable<FabProps['size']>, 'medium' | 'large' | 'extraLarge'> = {small: 'medium', medium: 'large', large: 'extraLarge'};
/** How far the label slides from the icon as it fades. */
const LABEL_TRAVEL = 8;
const GLYPH = {small: 24, medium: 24, large: 36};

/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Optional, because on device they never arrive. */
type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
/* The icon node is cloned with `color` and `size`, so it is read as an element that takes both. */
type IconElement = React.ReactElement<{color?: string; size?: number}>;

const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center', flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%'},
  labelBox: {flexShrink: 1, minWidth: 0},
  probing: {display: 'none'},
});

export function Fab({
  variant = 'primary', size = 'medium', icon, label, expanded = true, onPress, accessibilityLabel, style, ...rest
}: FabProps) {
  const theme = useTheme();
  const {colors, shape, elevation} = theme;
  /* An icon-only FAB with no name is an unlabelled button. Types cannot require it (a migrating call site may
     pass `aria-label`), so say so in development, once per mount rather than on every render. */
  const warned = React.useRef(false);
  if (!warned.current && isDev() && !accessibilityLabel && !rest['aria-label'] && !label) {
    warned.current = true;
    console.warn('Fab: pass accessibilityLabel (or label); an icon-only FAB has no accessible name.');
  }
  const dim = SIZES[size] || SIZES.medium;
  const radius = shape[RADII[size] || 'large'];
  /* Extend to the minimum target (48dp, more at large text), 4dp a side at most, without changing layout. */
  const slop = useSlop(dim, dim, {x: 4, y: 4});

  const {mounted, slideX} = useOverlayMotion(expanded || !icon, 'hint');
  const {slot, rtl, probing, moving, travel} = useFabTravel(expanded, !!label && !!icon);
  const extended = !!label && !probing && (mounted || moving);

  const skins = {
    surface: {container: colors.surfaceContainerHigh, content: colors.primary},
    primary: {container: colors.primaryContainer, content: colors.onPrimaryContainer},
    secondary: {container: colors.secondaryContainer, content: colors.onSecondaryContainer},
    tertiary: {container: colors.tertiaryContainer, content: colors.onTertiaryContainer},
  };
  const skin = skins[variant] || skins.primary;

  const tinted = React.isValidElement(icon)
    ? React.cloneElement(icon as IconElement, {
        color: skin.content,
        size: (icon as IconElement).props.size ?? GLYPH[size],
      })
    : icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || rest['aria-label'] || label}
      /* The same slop as the web `TouchTarget` below, so both targets agree at every text size. */
      hitSlop={slop}
      {...rest}
      style={({hovered, pressed}: PressState) => [
        styles.root,
        {
          minHeight: dim,
          minWidth: dim,
          paddingHorizontal: extended ? 20 : 0,
          paddingVertical: extended ? 8 : 0,
          borderRadius: radius,
          backgroundColor: skin.container,
        },
        /* M3 keeps level 3 while pressed; the state layer carries the press. Hover lifts it to level 4 (web only: hover
           never fires on device), and a press under the pointer drops it back to 3. */
        hovered && !pressed ? elevation.level4 : elevation.level3,
        style,
      ]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          <TouchTarget slop={slop} />
          <StateLayer color={skin.content} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
          <View style={{flexDirection: 'row', alignItems: 'center', gap: extended ? 12 : 0, flexShrink: 1, minWidth: 0}}>
            {label ? <View ref={slot}><Animated.View style={extended ? travel : null}>{tinted}</Animated.View></View> : tinted}
            {/* No clamp: the extended FAB's label is content-sized like Chip's and Button's, so the
                ellipsis can only fire spuriously. `Button` was fixed and `Fab` was missed in the same
                pass, which is why the sweep now classifies by whether the BOX can compress rather
                than by which file the label lives in. */}
            {/* Out of the layout, not unmounted, while the narrow width is measured: unmounting would cancel its fade. */}
            {label && (extended || probing) ? (
              <Animated.View style={[styles.labelBox, probing ? styles.probing : null, slideX(rtl ? LABEL_TRAVEL : -LABEL_TRAVEL)]}>
                <Text style={[textFace(theme), theme.typescale.labelLarge, {color: skin.content}]}>{label}</Text>
              </Animated.View>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
}
