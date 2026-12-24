import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {webProps} from '../../webStyle';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {chipSemantics, removeName, chipLabelProps} from './chipA11y';
import {TouchTarget, useMinTarget, useSlop} from '../TouchTarget';
import {chipSlops} from '../targetSlop';

const CHIP_HEIGHT = 32;

/**
 * Chip — assist, filter, input or suggestion. 32dp tall, outline by default, filled when selected.
 *
 * A filter chip shows a leading check when selected (and drops any leading icon to make room, the M3
 * rule). An input chip shows a trailing close affordance, which is its OWN pressable — nesting a
 * Pressable inside a Pressable is legal in RN and the inner one wins the touch, so the close target
 * and the chip body report separately.
 */
export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  label: string;
  icon?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  /** Accessible name of the remove button on an input chip: the full text, or a function of the chip label. Defaults to `Remove <label>`. */
  removeLabel?: string | ((label: string) => string);
  /** Touch-target reach above and below the 32dp chip, in dp (default 4, so 40dp). Chips wrap in rows 8dp apart; 4 is the most that never overlaps the row above or below. With a `ChipSet` `rowGap` of 16, pass 8 for the full 48dp. */
  touchSlop?: number;
  style?: object;
}

const styles = StyleSheet.create({
  chip: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: CHIP_HEIGHT, paddingHorizontal: 12, alignSelf: 'flex-start', maxWidth: '100%'},
  label: {flexShrink: 1},
  content: {flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, minWidth: 0},
  disabledSkin: {position: 'absolute', top: 0, start: 0, end: 0, bottom: 0},
});

export function Chip({variant = 'assist', label, icon, selected = false, disabled = false, onPress, onClose, removeLabel, touchSlop = 4, style}: ChipProps) {
  const {colors, shape, state, typescale} = useTheme();
  const corner = {borderRadius: shape.small};
  /* Web target. `touchSlop` caps the vertical reach so wrapped rows never overlap (see `touchSlop` above). Width is
     already past the minimum. A 1dp border sits inside the absolute child's origin, so it passes `border` too. */
  const slop = useSlop(48, CHIP_HEIGHT, {y: touchSlop});
  /* In an input chip the label button is 20dp inside the 32dp chip, so it may also claim the 6dp of chip above and
     below it, and the close glyph (18dp) the 7dp around it, both plus `touchSlop`. The close button is 48dp wide: it
     takes the 8dp gap to the label plus part of the label (never its centre), and the chip padding on the other
     side. Device `hitSlop` and the web `TouchTarget` use the same values, scaled with the text size. */
  const min = useMinTarget();
  const [labelW, setLabelW] = React.useState(48);
  const {label: labelSlop, close: closeSlop} = chipSlops(labelW, touchSlop, min);
  const filled = selected;
  const showCheck = variant === 'filter' && selected;
  const sem = chipSemantics(variant, selected, disabled);

  /* Disabled (M3): container or outline at 12% of onSurface, content at 38%. A separate layer carries the 12%, because a
     border or fill cannot take its own opacity; the host keeps a transparent border so the layout does not shift. */
  const skin = disabled
    ? (filled ? null : {borderWidth: 1, borderColor: 'transparent'})
    : filled ? {backgroundColor: colors.secondaryContainer} : {borderWidth: 1, borderColor: colors.outline};
  const disabledSkin = disabled ? (
    <View pointerEvents="none" style={[styles.disabledSkin, corner, filled ? {backgroundColor: colors.onSurface} : {borderWidth: 1, borderColor: colors.onSurface}, {opacity: state.disabledContainer}]} />
  ) : null;
  const content = disabled ? {opacity: state.disabledContent} : null;
  if (variant === 'input' && onClose) {
    return (
      <View style={[styles.chip, corner, skin, style]}>
        {disabledSkin}
        <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} onLayout={(e) => setLabelW(e.nativeEvent.layout.width)}
          accessibilityState={sem.state} {...webProps({'aria-pressed': sem.pressed})}
          hitSlop={labelSlop} style={[{flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1}, corner, content]}>
          {({pressed, hovered, focused}: PressState) => (<>
          <StateLayer color={filled ? colors.onSecondaryContainer : colors.onSurface} radius={shape.small} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
          {disabled ? null : <TouchTarget slop={labelSlop} />}
          {icon ? <Icon name={icon} size={18} color={filled ? colors.onSecondaryContainer : colors.primary} /> : null}
          <Text {...chipLabelProps()} style={[styles.label, typescale.labelLarge, {color: filled ? colors.onSecondaryContainer : colors.onSurface}]}>{label}</Text>
          </>)}
        </Pressable>
        <Pressable onPress={onClose} disabled={disabled} accessibilityRole="button" accessibilityLabel={removeName(label, removeLabel)} hitSlop={closeSlop} style={[{borderRadius: 9}, content]}>
          {({pressed, hovered, focused}: PressState) => (<>
          {disabled ? null : <TouchTarget slop={closeSlop} />}
          <StateLayer color={colors.onSurfaceVariant} radius={9} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
          <Icon name="close" size={18} color={colors.onSurfaceVariant} />
          </>)}
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={sem.state}
      {...webProps({'aria-pressed': sem.pressed})}
      accessibilityLabel={label}
      /* 32dp is the M3 chip height; the touch target has to be 48dp (scaled with text size), so vertical hitSlop
         closes the gap without changing the row's layout. Horizontal is left alone on purpose — chips sit
         side by side, and slop that overlapped a neighbour would steal its presses. */
      hitSlop={slop}
      style={[
        styles.chip,
        corner,
        skin,
        style,
      ]}>
      {({pressed, hovered, focused}: PressState) => (<>
      <StateLayer color={filled ? colors.onSecondaryContainer : colors.onSurface} radius={shape.small} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
      {disabledSkin}
      {disabled ? null : <TouchTarget slop={slop} border={filled ? 0 : 1} />}
      <View style={[styles.content, content]}>
      {showCheck ? <Icon name="check" size={18} color={colors.onSecondaryContainer} />
        : icon ? <Icon name={icon} size={18} color={filled ? colors.onSecondaryContainer : colors.primary} /> : null}
      {/* No `numberOfLines` clamp — the FIFTH instance of this defect, after `NavigationBar`,
          `ShortNavigationBar`, `SegmentedButton` and `Button`, and the one the sweep meant to close
          the class missed. Measured slack of exactly 0 on every label (Design 43.74/43.74,
          Engineering 75.34/75.34, aline@studio.com 114.52/114.52) with 270px free in the row, so the
          ellipsis fired on labels that fit and the raster read "Desi…", "Engineeri…". A chip label is
          one or two short words by contract and the box can never be compressed below content width,
          so the clamp could only ever fire spuriously. */}
      <Text {...chipLabelProps()} style={[styles.label, typescale.labelLarge, {color: filled ? colors.onSecondaryContainer : colors.onSurface}]}>{label}</Text>
      {variant === 'input' && onClose ? (
        /* The glyph is 18dp, so `closeSlop` reaches 15dp each side (48dp wide) and follows the text size. The
           close affordance is the smallest target in the library. */
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={removeName(label, removeLabel)} hitSlop={closeSlop} style={{borderRadius: 9}}>
          {({pressed, hovered, focused}: PressState) => (<>
          <TouchTarget slop={closeSlop} />
          <StateLayer color={colors.onSurfaceVariant} radius={9} pressed={pressed} hovered={hovered} focused={focused} />
          <Icon name="close" size={18} color={colors.onSurfaceVariant} />
          </>)}
        </Pressable>
      ) : null}
      </View>
      </>)}
    </Pressable>
  );
}

/** A wrapping row of chips. */
export function ChipSet({children, style, rowGap}: {children?: React.ReactNode; style?: object; rowGap?: number}) {
  return <View style={[{flexDirection: 'row', flexWrap: 'wrap', gap: 8}, rowGap != null ? {rowGap} : null, style]}>{children}</View>;
}
