import React from 'react';
import {View, StyleSheet} from '../rn';
import {useTheme} from '../theme/ThemeContext';

/**
 * The M3 state layer, as an overlay View.
 *
 * On the web this is a `::before` tinting the container at 8% on hover and 10% on press. React
 * Native has no pseudo-elements, so it has to be a real absolutely-positioned sibling — which is
 * why every interactive component in this library renders this layer as a sibling of its content,
 * absolutely filled, with `pointerEvents: 'none'` so it never eats the press it is reporting.
 *
 * Because the layer carries its own `radius`, the host does NOT need `overflow: 'hidden'` to clip it
 * — which matters, because on iOS `overflow: 'hidden'` and `shadow*` on the same View cancel out and
 * the elevation disappears.
 *
 * Not exported as a design-system component (it is machinery, not a primitive), just shared.
 *
 * Typed here, in JSDoc, so TypeScript callers see the real contract: every prop is optional — the
 * hosts pass no `style`, and `hovered`/`focused` are undefined off the web.
 *
 * @param {{color?: string, pressed?: boolean, hovered?: boolean | undefined, focused?: boolean | undefined, radius?: number,
 *   style?: import('react-native').StyleProp<import('react-native').ViewStyle>}} props
 */
export function StateLayer({color, pressed, hovered, focused, radius = 0, style}) {
  const {colors, state} = useTheme();
  const opacity = pressed ? state.pressed : focused ? state.focus : hovered ? state.hover : 0;
  if (!opacity) return null;
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        /* `radius`, not 'inherit'. React Native takes numbers for borderRadius and has no CSS
           keyword support — 'inherit' is silently ignored on device, which would leave a square
           overlay sitting on top of every rounded button. The caller passes its own radius. */
        {backgroundColor: color || colors.onSurface, opacity, borderRadius: radius},
        style,
      ]}
    />
  );
}
