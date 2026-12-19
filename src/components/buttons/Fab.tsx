import React from 'react';
import {Pressable, Text, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {isDev} from '../../isDev.js';
import {textFace} from '../../theme/typeface.js';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';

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
 */
export interface FabProps {
  variant?: 'surface' | 'primary' | 'secondary' | 'tertiary';
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  label?: string;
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
const GLYPH = {small: 24, medium: 24, large: 36};

/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Optional, because on device they never arrive. */
type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
/* The icon node is cloned with `color` and `size`, so it is read as an element that takes both. */
type IconElement = React.ReactElement<{color?: string; size?: number}>;

const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center', flexDirection: 'row', alignSelf: 'flex-start', maxWidth: '100%'},
  label: {fontSize: 14, lineHeight: 20, fontWeight: '500', flexShrink: 1, minWidth: 0},
});

export function Fab({
  variant = 'primary', size = 'medium', icon, label, onPress, accessibilityLabel, style, ...rest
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
  /* Small is 40dp: extend to the 48dp minimum, 4dp a side at most, without changing layout. */
  const slop = useSlop(dim, dim, {x: 4, y: 4});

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
      /* Small is 40dp: extend the target to the 48dp minimum without changing layout. */
      hitSlop={dim < 48 ? Math.ceil((48 - dim) / 2) : undefined}
      {...rest}
      style={({hovered, pressed}: PressState) => [
        styles.root,
        {
          minHeight: dim,
          minWidth: dim,
          paddingHorizontal: label ? 20 : 0,
          paddingVertical: label ? 8 : 0,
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
          <View style={{flexDirection: 'row', alignItems: 'center', gap: label ? 12 : 0, flexShrink: 1, minWidth: 0}}>
            {tinted}
            {/* No clamp: the extended FAB's label is content-sized like Chip's and Button's, so the
                ellipsis can only fire spuriously. `Button` was fixed and `Fab` was missed in the same
                pass, which is why the sweep now classifies by whether the BOX can compress rather
                than by which file the label lives in. */}
            {label ? <Text style={[styles.label, textFace(theme), {color: skin.content}]}>{label}</Text> : null}
          </View>
        </>
      )}
    </Pressable>
  );
}
