import React from 'react';
import {View, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';

/**
 * Hairline rule between content.
 *
 * `StyleSheet.hairlineWidth` rather than 1 is deliberate: on a 3x screen a 1dp rule is three
 * physical pixels and reads as a heavy line, which is why M3 dividers look wrong when ported
 * naively. hairlineWidth resolves to the thinnest line the display can draw.
 */
export interface DividerProps {
  /** 'full' spans the container; 'inset' indents 16dp both ends; 'middle-inset' indents the start only. Vertical
   *  rules indent along their own axis: the top and bottom, or the top only. */
  variant?: 'full' | 'inset' | 'middle-inset';
  vertical?: boolean;
  style?: object;
}

export function Divider({variant = 'full', vertical = false, style}: DividerProps) {
  const {colors} = useTheme();
  /* The inset shortens the rule along its own axis. On a vertical rule a horizontal margin would only push it
     sideways, which is what it did before. */
  const inset = vertical
    ? variant === 'inset' ? {marginVertical: 16} : variant === 'middle-inset' ? {marginTop: 16} : null
    : variant === 'inset' ? {marginHorizontal: 16} : variant === 'middle-inset' ? {marginStart: 16} : null;
  return (
    <View
      accessibilityRole="none"
      style={[
        vertical
          ? {width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.outlineVariant}
          : {height: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.outlineVariant},
        inset,
        style,
      ]}
    />
  );
}
