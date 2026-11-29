import React from 'react';
import {Text, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';

/** Story-only helpers: text that follows the theme, and a right-to-left frame. */
export function ThemedText({children}: {children?: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{children}</Text>;
}

export function Rtl({children}: {children?: React.ReactNode}) {
  return <View style={{direction: 'rtl'} as object}>{children}</View>;
}

export const LONG =
  'Your changes to this document, including every comment and suggestion from the last review, will be lost for everyone who has access to it.';
