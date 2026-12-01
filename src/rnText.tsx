/**
 * `Text` and `TextInput` for the seam: the real React Native ones, with the theme's `typeface.plain` put under
 * the caller's style (ADR 0001). Every component that draws text through `../rn` therefore gets the consumer's
 * face with no per-component code, and under the shipped theme on the web `Roboto-Regular` is resolved to a CSS
 * stack instead of reaching the browser as a family name it does not know.
 *
 * The face goes first in the style array, so a `fontFamily` the caller (or a component that already spreads
 * `textFace`) sets still wins, and applying it twice is a no-op. Outside a `ThemeProvider` the context is null
 * and nothing is added. Imports only `ThemeContext` and `typeface.js`, so the seam does not pull the catalogue.
 */
import React from 'react';
import {Text as RNText, TextInput as RNTextInput, type TextProps, type TextInputProps} from 'react-native';
import {ThemeContext} from './theme/ThemeContext';
import {withTextFace} from './theme/typeface.js';

export const Text = React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>(function Text(props, ref) {
  const theme = React.useContext(ThemeContext) as {typeface?: Record<string, string>} | null;
  return <RNText ref={ref} {...props} style={withTextFace(props.style, theme) as TextProps['style']} />;
});

export const TextInput = React.forwardRef<React.ComponentRef<typeof RNTextInput>, TextInputProps>(function TextInput(props, ref) {
  const theme = React.useContext(ThemeContext) as {typeface?: Record<string, string>} | null;
  return <RNTextInput ref={ref} {...props} style={withTextFace(props.style, theme) as TextInputProps['style']} />;
});
