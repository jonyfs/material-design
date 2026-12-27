import React from 'react';
import {View, Text, Platform, type ViewStyle} from '../../rn';
import {Svg, Rect, Circle, Defs, LinearGradient, Stop} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {fixtures, grid} from './core';

/** Section heading inside a screen. `level` is the heading level on the web (1 when omitted). */
export function SectionTitle({children, action, level}: {children: string; action?: React.ReactNode; level?: 1 | 2 | 3 | 4 | 5 | 6}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40}}>
      <Text accessibilityRole="header" {...webProps({'aria-level': level})} style={[typescale.titleMedium, {color: colors.onSurface}]}>{children}</Text>
      {action}
    </View>
  );
}

/** Responsive grid that measures ITS OWN width, so it works in a narrow list pane and on a wide screen alike. */
export function Grid({children, minItem = 240, gap = 12}: {children: React.ReactNode; minItem?: number; gap?: number}) {
  const [w, setW] = React.useState(0);
  const {ready, itemWidth} = grid.itemLayout(w, minItem, gap);
  const items = React.Children.toArray(children);
  // Items are always mounted. A hidden section (display: none while a detail is open) reports width 0:
  // keep the last positive width instead, or the items unmount and focus has nothing to return to.
  // Before the first positive width the items stay mounted but invisible (and unfocusable on the web), so the
  // stacked one-column first paint never shows.
  const pending: ViewStyle = Platform.OS === 'web' ? ({visibility: 'hidden'} as unknown as ViewStyle) : {opacity: 0};
  return (
    <View onLayout={(e) => setW((prev) => grid.keepWidth(prev, e.nativeEvent.layout.width))} style={{flexDirection: 'row', flexWrap: 'wrap', gap}}>
      {items.map((c, i) => <View key={i} style={[{width: ready ? itemWidth! : '100%'}, ready ? null : pending]}>{c}</View>)}
    </View>
  );
}

/**
 * Token-colored image placeholder (no external image). Same seed, same picture. Decorative by default.
 */
export function Placeholder({seed, height = 120, label, radius}: {seed: string; height?: number; label?: string; radius?: number}) {
  const {colors, shape} = useTheme();
  const roles = [
    [colors.primaryContainer, colors.tertiaryContainer, colors.primary],
    [colors.secondaryContainer, colors.primaryContainer, colors.secondary],
    [colors.tertiaryContainer, colors.secondaryContainer, colors.tertiary],
  ];
  const h = fixtures.hash(seed);
  const [a, b, c] = roles[h % 3];
  /* Per instance: two themes on one page (Mode `Both`) must not share a gradient. Only word characters and `-`
     survive in a `url(#…)` reference. */
  const id = 'ph' + React.useId().replace(/[^\w-]/g, '');
  return (
    <View
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessible={!!label}
      style={{height, width: '100%', overflow: 'hidden', borderRadius: radius ?? shape.medium, backgroundColor: a}}>
      <Svg width="100%" height="100%" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Rect width="200" height="100" fill={`url(#${id})`} />
        <Circle cx={30 + (h % 140)} cy={20 + (h % 50)} r={28 + (h % 20)} fill={c} opacity={0.25} />
        <Circle cx={170 - (h % 90)} cy={90 - (h % 40)} r={18 + (h % 24)} fill={c} opacity={0.18} />
      </Svg>
    </View>
  );
}
