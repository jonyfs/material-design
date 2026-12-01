import React from 'react';
import {Animated, Pressable, StyleSheet, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {motion} from '../../theme/tokens.js';
import {webProps} from '../../webStyle';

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
 * The morph is a 200ms timing of container radius, colour and glyph rotation. With reduced motion it
 * snaps. The glyph is cross-faded by swapping `icon` and `expandedIcon`, never by animating the font.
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
  style?: object;
}

const SIZES = {medium: 56, large: 96};
const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center'},
  glyph: {alignItems: 'center', justifyContent: 'center'},
});

type IconElement = React.ReactElement<{color?: string; size?: number}>;

export function ToggleFab({
  expanded = false, onExpandedChange, icon, expandedIcon, label, size = 'medium', controlsMenu = true, style,
}: ToggleFabProps) {
  const {colors, elevation} = useTheme();
  const reduced = useReducedMotion();
  const progress = React.useRef(new Animated.Value(expanded ? 1 : 0)).current;
  React.useEffect(() => {
    if (reduced) { progress.setValue(expanded ? 1 : 0); return undefined; }
    const anim = Animated.timing(progress, {toValue: expanded ? 1 : 0, duration: motion.duration.short4, useNativeDriver: false});
    anim.start();
    return () => anim.stop();
  }, [expanded, reduced, progress]);

  const dim = SIZES[size];
  const closedRadius = size === 'large' ? 28 : 16;
  const radius = progress.interpolate({inputRange: [0, 1], outputRange: [closedRadius, dim / 2]});
  const bg = progress.interpolate({inputRange: [0, 1], outputRange: [colors.primaryContainer, colors.primary]});
  const rotate = progress.interpolate({inputRange: [0, 1], outputRange: ['0deg', expandedIcon ? '0deg' : '45deg']});
  const glyph = size === 'large' ? 36 : 24;
  const shown = expanded && expandedIcon ? expandedIcon : icon;
  const tint = expanded ? colors.onPrimary : colors.onPrimaryContainer;
  const tinted = React.isValidElement(shown) ? React.cloneElement(shown as IconElement, {color: tint, size: glyph}) : shown;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{expanded}}
      {...webProps({'aria-expanded': expanded, 'aria-haspopup': controlsMenu ? 'menu' : undefined})}
      onPress={() => onExpandedChange?.(!expanded)}
      style={[styles.root, {width: dim, height: dim}, style]}>
      <Animated.View style={[styles.root, {width: dim, height: dim, borderRadius: radius, backgroundColor: bg}, elevation.level3]}>
        <Animated.View style={[styles.glyph, {transform: [{rotate}]}]}>{tinted}</Animated.View>
      </Animated.View>
    </Pressable>
  );
}
