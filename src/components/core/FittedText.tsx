import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import type {LayoutChangeEvent} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {fitLadder, pickRole} from './fitRole.js';

/**
 * Single-line text that steps DOWN the type scale before it is cut: a clock time or a price that is
 * `displaySmall` when there is room, `headlineLarge` when there is less, and so on, and only truncated
 * with an ellipsis once the last role still does not fit.
 *
 * Big numbers are the case that matters. "$1,250,000.00" at 36sp is the right size on a tablet and a
 * clipped string on a 320dp phone or at a large system font size, and a clipped amount is a wrong amount.
 *
 * How it decides: every role of the ladder is set once in a hidden, non-wrapping, non-interactive copy
 * and measured with `onLayout`; the pure `pickRole` (unit tested) takes the first role whose width fits
 * the container. Measuring the real text, not guessing from characters, is what makes it honour the
 * system font scale: on device the measurer scales with it, so a larger font simply picks a smaller role.
 * The visible text stays invisible (opacity 0, still in the layout) until a role is chosen, so there is no
 * flash of the largest size.
 *
 * `fontScale` multiplies the type scale on top of the system setting. Leave it at 1 on a device; it is
 * for the web, where the browser does not scale React Native font sizes, and for stories.
 *
 * Assistive technology reads the one visible text node; the measuring copies are hidden from it. When the
 * last role truncates, the full string is still in the DOM, so a screen reader reads all of it.
 */
export interface FittedTextProps {
  /** The text to draw. One line only. */
  children: string;
  /** Typescale roles, largest first. Default: displaySmall, headlineLarge, headlineMedium, headlineSmall, titleLarge. */
  roles?: string[];
  /** The last role to step down to; the ladder stops here (inclusive) and truncates beyond it. */
  minRole?: string;
  /** Extra multiplier applied to the type scale. Leave at 1 on device. */
  fontScale?: number;
  /** Color and alignment overrides. Defaults to the `onSurface` color. */
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', overflow: 'hidden'},
  measure: {position: 'absolute', top: 0, start: 0, width: 100000, opacity: 0},
  probe: {alignSelf: 'flex-start'},
});

type RoleStyle = {fontSize?: number | undefined; lineHeight?: number | undefined};

export function FittedText({children, roles, minRole, fontScale = 1, style}: FittedTextProps) {
  const {colors, typescale} = useTheme();
  const ladder = React.useMemo(() => fitLadder(roles, minRole), [roles, minRole]);
  const [available, setAvailable] = React.useState<number | undefined>();
  const [measured, setMeasured] = React.useState<Record<string, number>>({});
  const scale = (role: string): RoleStyle => {
    const base = (typescale as Record<string, RoleStyle>)[role] ?? {};
    if (fontScale === 1) return base;
    return {
      ...base,
      fontSize: base.fontSize ? base.fontSize * fontScale : base.fontSize,
      lineHeight: base.lineHeight ? base.lineHeight * fontScale : base.lineHeight,
    };
  };
  /* A width belongs to one (text, role, scale). Keying by all three means a stale measurement can never be
     read after the text or the scale changes: the new key is simply missing until it is measured. */
  const keyOf = (role: string) => `${role}|${fontScale}|${children}`;
  const widths = ladder.map((r) => measured[keyOf(r)]);
  const pick = pickRole(widths, available);
  const role = ladder[pick ? pick.index : 0] ?? '';
  const base = scale(role);

  const onRoot = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width * 100) / 100;
    setAvailable((a) => (a === w ? a : w));
  };

  return (
    <View style={styles.root} onLayout={onRoot}>
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[base, {color: colors.onSurface, opacity: pick ? 1 : 0}, style]}>
        {children}
      </Text>
      <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.measure}>
        {ladder.map((r) => (
          <Text
            key={keyOf(r)}
            style={[scale(r), styles.probe, {color: colors.onSurface}, style]}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              const k = keyOf(r);
              setMeasured((m) => (m[k] === w ? m : {...m, [k]: w}));
            }}>
            {children}
          </Text>
        ))}
      </View>
    </View>
  );
}
