import React from 'react';
import {View, Text, type ViewStyle} from '../../rn';
import {MaterialShape} from '../expressive/MaterialShape';
import {crestInk} from './crestInk.js';

/**
 * The mark of a brand: one of its shapes filled with its seed colour, with a short code on top.
 *
 * It sits on the raw seed colour, not on a role of the scheme, so it looks the same outside and inside that brand's
 * theme: a list of shops or workspaces can be read before any of them is applied. For a person use `Avatar`.
 *
 * Decorative by default, because the name of the brand is normally written beside it. Alone, give it an
 * `accessibilityLabel` and it becomes an image with that name.
 */
export interface CrestProps {
  /** Up to about three characters. */
  code: string;
  /** The brand colour: hex, `rgb()`, `rgba()` or a CSS colour name. The code is black or white, whichever reads better on it. */
  seed: string;
  /** `MaterialShape` names that carry the brand. A circle when the list is empty. */
  shapes: string[];
  /** Which of `shapes` to draw; wraps around the list. */
  shapeIndex?: number;
  size?: number;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

export function Crest({code, seed, shapes, shapeIndex = 0, size = 56, accessibilityLabel, style}: CrestProps) {
  const a11y = accessibilityLabel
    ? {accessible: true, accessibilityRole: 'image' as const, accessibilityLabel}
    : {'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const};
  return (
    <View {...a11y} style={[{width: size, height: size, alignItems: 'center', justifyContent: 'center'}, style]}>
      <MaterialShape name={shapes[((shapeIndex % shapes.length) + shapes.length) % shapes.length] ?? 'circle'} size={size} color={seed} />
      <Text style={{position: 'absolute', color: crestInk(seed), fontWeight: '700', fontSize: Math.round(size * 0.3)}}>{code}</Text>
    </View>
  );
}
