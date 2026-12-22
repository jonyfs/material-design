import React from 'react';
import {Animated, View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {BUTTON_SIZES, SPLIT_TRAILING, type ButtonSize} from '../buttons/buttonSizes';
import {Icon} from '../core/Icon';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {useMotionValue} from '../useMotionValue';

/**
 * Split button (M3 Expressive) — a primary action joined to a trailing chevron that opens more. The
 * two halves are separate pressables sharing one silhouette: full outer corners, small inner ones.
 * That inner-corner squaring is set per half here (RN has no positional selectors). One chevron
 * turns 180° on a spring as it opens, and jumps there under reduced motion.
 *
 * Both halves are a Button with the same `variant` and `size`, so the height, fill, outline, shadow and
 * disabled tones come from one place and cannot differ (#354).
 *
 * The menu itself is the caller's — this renders the two-part trigger and calls onToggle; wire a Menu
 * below it in your layout (RN has no portal in the base library).
 */
export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  /** The Button sizes, applied to both halves. `s` is the 40dp baseline. */
  size?: ButtonSize;
  open?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  /** Accessible name of the trailing half. */
  moreLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  /* The halves stretch, so a label that wraps grows both; only the leading one gives up width. */
  row: {flexDirection: 'row', gap: 2, alignSelf: 'flex-start', alignItems: 'stretch', maxWidth: '100%'},
  lead: {alignSelf: 'stretch', flexShrink: 1},
  trail: {alignSelf: 'stretch', flexShrink: 0},
});

/** The turning glyph. Button tints an icon by cloning it with `color`, so this takes the colour and hands it on. */
function Chevron({open, size, color}: {open: boolean; size: number; color?: string}) {
  const {motion} = useTheme();
  const turn = useMotionValue(open ? 1 : 0, {spring: motion.spring.standardFastSpatial, kind: 'spatial', native: true});
  return (
    <Animated.View style={{transform: [{rotate: turn.interpolate({inputRange: [0, 1], outputRange: ['0deg', '180deg']})}]}}>
      <Icon name="arrow_drop_down" size={size} {...(color ? {color} : {})} />
    </Animated.View>
  );
}

export function SplitButton({label, icon, variant = 'filled', size = 's', open = false, disabled = false, onPress, onToggle, moreLabel = 'More actions', style}: SplitButtonProps) {
  const {shape} = useTheme();
  const trailing = SPLIT_TRAILING[size] || SPLIT_TRAILING.s;
  /* Half the height, not `shape.full` itself: beside a 9999dp corner CSS scales all four radii down together, and the
     8dp inner ones vanish. `min` keeps a theme whose full corner is smaller. */
  const outer = Math.min(shape.full, (BUTTON_SIZES[size] || BUTTON_SIZES.s).height / 2);
  const leadCorners = {borderTopStartRadius: outer, borderBottomStartRadius: outer, borderTopEndRadius: shape.small, borderBottomEndRadius: shape.small};
  const trailCorners = {borderTopStartRadius: shape.small, borderBottomStartRadius: shape.small, borderTopEndRadius: outer, borderBottomEndRadius: outer};
  return (
    <View style={[styles.row, style]}>
      <Button
        variant={variant}
        size={size}
        icon={icon}
        disabled={disabled}
        onPress={onPress}
        style={[styles.lead, leadCorners]}>
        {label}
      </Button>
      <Button
        variant={variant}
        size={size}
        icon={<Chevron open={open} size={trailing.icon} />}
        disabled={disabled}
        {...(onToggle ? {onPress: onToggle} : {})}
        accessibilityLabel={moreLabel}
        /* The device reads `accessibilityState`, the web the ARIA attributes. It replaces Button's own, so `disabled` is repeated. */
        {...({accessibilityState: {expanded: open, disabled}} as object)}
        {...webProps(webAria({haspopup: 'menu', expanded: open}))}
        style={[styles.trail, trailCorners, {paddingHorizontal: trailing.paddingHorizontal}]}
      />
    </View>
  );
}
