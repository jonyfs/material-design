import React from 'react';
import {Animated, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import type {PressState} from '../pressState';
import {StateLayer} from '../StateLayer';
import {useMotionValue} from '../useMotionValue';

/**
 * Toggle FAB (ToggleFloatingActionButton in Compose Material 3): the trigger of a FAB menu. Closed it is
 * a rounded-square `primaryContainer` button with the open glyph; expanded it morphs into a full-radius
 * `primary` circle and the glyph turns into the close glyph.
 *
 * It is controlled: `expanded` comes from the caller (the same flag that shows the menu items) and
 * `onExpandedChange` reports the press, so the morph can never disagree with the menu. The accessible
 * name is ONE stable `label` and the state is carried by `aria-expanded`, so a screen reader says
 * "Create, button, expanded" instead of hearing a different name each time.
 *
 * The morph runs on the theme's springs: radius and glyph rotation on `expressiveFastSpatial`, colour on
 * `expressiveDefaultEffects`. With reduced motion the shape snaps and the colour still changes smoothly. The state
 * layer and the focus ring follow the radius while it moves. The glyph is cross-faded by swapping `icon` and `expandedIcon`, never by animating the font.
 * The button is 56dp (or 96dp large), above the 48dp minimum.
 */
export interface ToggleFabProps {
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Shown while closed, for example an add icon. */
  icon: React.ReactNode;
  /** Shown while expanded, usually a close icon. Defaults to `icon`, rotated 45 degrees. */
  expandedIcon?: React.ReactNode;
  /** Accessible name, for example "Create". Required: the glyphs carry no text. */
  label: string;
  size?: 'medium' | 'large';
  /** Set when the button controls a menu, so assistive technology announces the popup. */
  controlsMenu?: boolean;
  /** The pressable element, for example to give focus back to it when the menu closes. */
  ref?: React.Ref<any>;
  style?: object;
}

const SIZES = {medium: {dim: 56, corner: 'large', glyph: 24}, large: {dim: 96, corner: 'extraLarge', glyph: 36}} as const;
const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center'},
  glyph: {alignItems: 'center', justifyContent: 'center'},
});

type IconElement = React.ReactElement<{color?: string; size?: number}>;

export function ToggleFab({
  expanded = false, onExpandedChange, icon, expandedIcon, label, size = 'medium', controlsMenu = true, ref, style,
}: ToggleFabProps) {
  const {colors, elevation, motion, shape} = useTheme();
  const {dim, corner, glyph} = SIZES[size];
  const on = expanded ? 1 : 0;
  const form = useMotionValue(on, {spring: motion.spring.expressiveFastSpatial, kind: 'spatial'});
  const tone = useMotionValue(on, {spring: motion.spring.expressiveDefaultEffects, kind: 'effects'});
  const radius = form.interpolate({inputRange: [0, 1], outputRange: [shape[corner], dim / 2]});
  const rotate = form.interpolate({inputRange: [0, 1], outputRange: ['0deg', expandedIcon ? '0deg' : '45deg']});
  const bg = tone.interpolate({inputRange: [0, 1], outputRange: [colors.primaryContainer, colors.primary], extrapolate: 'clamp'});
  const shown = expanded && expandedIcon ? expandedIcon : icon;
  const tint = expanded ? colors.onPrimary : colors.onPrimaryContainer;
  const tinted = React.isValidElement(shown) ? React.cloneElement(shown as IconElement, {color: tint, size: glyph}) : shown;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{expanded}}
      {...webProps({'aria-expanded': expanded, 'aria-haspopup': controlsMenu ? 'menu' : undefined})}
      onPress={() => onExpandedChange?.(!expanded)}
      style={[styles.root, {width: dim, height: dim}, style]}>
      {({pressed, hovered, focused}: PressState) => (
        <Animated.View style={[styles.root, {width: dim, height: dim, borderRadius: radius, backgroundColor: bg}, elevation.level3]}>
          <StateLayer color={tint} radius={radius} pressed={pressed} hovered={hovered} focused={focused} />
          <Animated.View style={[styles.glyph, {transform: [{rotate}]}]}>{tinted}</Animated.View>
        </Animated.View>
      )}
    </Pressable>
  );
}
