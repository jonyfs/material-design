import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {webProps} from '../../webStyle';
import {chipSemantics, removeName} from './chipA11y';
import {TouchTarget} from '../TouchTarget';
import {slopFor} from '../targetSlop';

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
  chip: {flexDirection: 'row', alignItems: 'center', gap: 8, height: CHIP_HEIGHT, paddingHorizontal: 12, borderRadius: 8, alignSelf: 'flex-start', maxWidth: '100%'},
  label: {flexShrink: 1},
});

export function Chip({variant = 'assist', label, icon, selected = false, disabled = false, onPress, onClose, removeLabel, touchSlop = 4, style}: ChipProps) {
  const {colors, typescale} = useTheme();
  const filled = selected;
  const showCheck = variant === 'filter' && selected;
  const sem = chipSemantics(variant, selected, disabled);

  const skin = filled ? {backgroundColor: colors.secondaryContainer} : {borderWidth: 1, borderColor: colors.outline};
  if (variant === 'input' && onClose) {
    return (
      <View style={[styles.chip, skin, disabled ? {opacity: 0.38} : null, style]}>
        <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
          accessibilityState={sem.state} {...webProps({'aria-pressed': sem.pressed})}
          hitSlop={slopFor(CHIP_HEIGHT, 48, touchSlop)} style={{flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 8, flexShrink: 1}}>
          {disabled ? null : <TouchTarget slop={slopFor(CHIP_HEIGHT, 48, touchSlop)} />}
          {icon ? <Icon name={icon} size={18} color={filled ? colors.onSecondaryContainer : colors.primary} /> : null}
          <Text numberOfLines={1} style={[styles.label, typescale.labelLarge, {color: filled ? colors.onSecondaryContainer : colors.onSurface}]}>{label}</Text>
        </Pressable>
        <Pressable onPress={onClose} disabled={disabled} accessibilityRole="button" accessibilityLabel={removeName(label, removeLabel)} hitSlop={15} style={{borderRadius: 9}}>
          <Icon name="close" size={18} color={colors.onSurfaceVariant} />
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
      /* 32dp is the M3 chip height; the touch target has to be 48dp, so 8dp of vertical hitSlop closes
         the gap without changing the row's layout. Horizontal is left alone on purpose — chips sit
         side by side, and slop that overlapped a neighbour would steal its presses. */
      hitSlop={slopFor(CHIP_HEIGHT, 48, touchSlop)}
      style={[
        styles.chip,
        filled
          ? {backgroundColor: colors.secondaryContainer}
          : {borderWidth: 1, borderColor: colors.outline},
        disabled ? {opacity: 0.38} : null,
        style,
      ]}>
      {disabled ? null : <TouchTarget slop={slopFor(CHIP_HEIGHT, 48, touchSlop)} />}
      {showCheck ? <Icon name="check" size={18} color={colors.onSecondaryContainer} />
        : icon ? <Icon name={icon} size={18} color={filled ? colors.onSecondaryContainer : colors.primary} /> : null}
      {/* No `numberOfLines` clamp — the FIFTH instance of this defect, after `NavigationBar`,
          `ShortNavigationBar`, `SegmentedButton` and `Button`, and the one the sweep meant to close
          the class missed. Measured slack of exactly 0 on every label (Design 43.74/43.74,
          Engineering 75.34/75.34, aline@studio.com 114.52/114.52) with 270px free in the row, so the
          ellipsis fired on labels that fit and the raster read "Desi…", "Engineeri…". A chip label is
          one or two short words by contract and the box can never be compressed below content width,
          so the clamp could only ever fire spuriously. */}
      <Text numberOfLines={1} style={[styles.label, typescale.labelLarge, {color: filled ? colors.onSecondaryContainer : colors.onSurface}]}>{label}</Text>
      {variant === 'input' && onClose ? (
        /* hitSlop 15, not 8: the glyph is 18dp, so 8 reaches 34 and the M3 minimum is 48. The close
           affordance is the smallest target in the library and was the one still under it. */
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={removeName(label, removeLabel)} hitSlop={15}>
          <Icon name="close" size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

/** A wrapping row of chips. */
export function ChipSet({children, style, rowGap}: {children?: React.ReactNode; style?: object; rowGap?: number}) {
  return <View style={[{flexDirection: 'row', flexWrap: 'wrap', gap: 8}, rowGap != null ? {rowGap} : null, style]}>{children}</View>;
}
