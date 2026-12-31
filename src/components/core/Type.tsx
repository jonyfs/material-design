import React from 'react';
import {Text, TextAncestor, type TextProps} from '../../rn';
import {webProps} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import type tokens from '../../theme/tokens.js';

type Theme = ReturnType<typeof useTheme>;

export interface TypeProps extends TextProps {
  /** The typescale role that sets size, line height, weight and tracking. */
  variant?: keyof typeof tokens.typescale;
  /** The scheme color role of the text. A color outside the scheme goes in `style`. */
  color?: keyof Theme['colors'];
  /** Makes the text a heading. The web keeps the level; a device announces a heading without one. Wins over `role` and `accessibilityRole`. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  ref?: React.Ref<any>;
}

const Nested = React.createContext(false);

/**
 * Text in a typescale role and a scheme color, both read from the nearest theme.
 *
 * The prop for the typescale role is `variant`, not `role`: `role` is React Native's ARIA prop and keeps that meaning.
 * `level` and `variant` are independent, so the heading outline does not depend on how large a heading looks.
 * A `Type` inside another one keeps the outer role and color for whatever it does not set.
 */
export function Type({variant, color, level, style, ...rest}: TypeProps) {
  const {colors, typescale} = useTheme();
  /* Both are read: a device's `View` between two `Type`s stops the style, so the inner one takes the defaults. */
  const underType = React.useContext(Nested);
  const underText = React.useContext(TextAncestor);
  const nested = underType && underText;
  const role = variant ?? (nested ? undefined : 'bodyLarge');
  const ink = color ?? (nested ? undefined : 'onSurface');
  /* `role` wins over `accessibilityRole` on the web and on device, so both are set: a `role` passed with `level`
     must not take the heading away. */
  const heading = level ? {role: 'heading' as const, accessibilityRole: 'header' as const, ...webProps({'aria-level': level})} : null;
  return (
    <Nested.Provider value>
      <Text {...rest} {...heading} style={[role ? typescale[role] : null, ink ? {color: colors[ink]} : null, style]} />
    </Nested.Provider>
  );
}
