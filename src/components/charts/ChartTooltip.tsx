import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * The interaction layer every chart shares: a tooltip, a selection callback, and a hit target per mark.
 *
 * FOUR THINGS DECIDED HERE, because deciding them once is the only way 22 charts behave the same.
 *
 * 1. PRESS-IN SHOWS, PRESS-OUT ACTIVATES. React Native has no hover, so a tooltip cannot be a hover
 *    affordance and a tap cannot mean both "tell me" and "take me there". Pressing a mark shows its
 *    tooltip; releasing on it fires `onSelect`. On the web `onPointerEnter` also shows the tooltip, so a
 *    mouse gets the hover behaviour it expects without the touch path changing.
 *
 * 2. ONE DATUM SHAPE. Every chart reports `{seriesIndex, seriesLabel, index, label, value, extra}` —
 *    so a caller can route a treemap cell and a line point through the same handler. A per-chart payload
 *    would make "click through to the underlying rows" a different integration each time, which is the
 *    whole thing this feature exists to avoid.
 *
 * 3. MARKS ARE FOCUSABLE, NOT JUST TAPPABLE. A chart whose only route to the data is a pointer excludes
 *    keyboard and screen-reader users from the ONE part of a chart that carries the numbers. Each hit
 *    target is a real button with an accessible name built from the datum, so tabbing through a chart
 *    reads it out point by point.
 *
 * 4. HIT TARGETS ARE RECTANGLES OVER THE MARK, NOT THE MARK ITSELF. A 3px line point or a 2px sankey
 *    ribbon cannot be pressed. The overlay is sized to the slot the mark occupies, with a floor, so the
 *    target is reachable even when the drawing is not.
 */
export interface ChartDatum {
  seriesIndex?: number;
  seriesLabel?: string;
  index?: number;
  label?: string;
  value?: number;
  extra?: Record<string, unknown>;
}

const styles = StyleSheet.create({
  layer: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  hit: {position: 'absolute'},
  tip: {position: 'absolute', paddingVertical: 8, paddingHorizontal: 12, maxWidth: 220},
  tipRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
});

/**
 * Shared state for one chart. Returns the active datum, the props for a hit target, and the tooltip
 * element to render last so it paints above the marks.
 */
export function useChartSelection({onSelect, format}: {onSelect?: (d: ChartDatum) => void; format?: (d: ChartDatum) => string} = {}) {
  const [active, setActive] = React.useState<{d: ChartDatum; x: number; y: number} | null>(null);
  const show = React.useCallback((d: ChartDatum, x: number, y: number) => setActive({d, x, y}), []);
  const hide = React.useCallback(() => setActive(null), []);
  const describe = React.useCallback((d: ChartDatum) => (format ? format(d)
    : [d.seriesLabel, d.label, d.value != null ? String(d.value) : null].filter(Boolean).join(' · ')), [format]);

  /** Props for one hit target. `box` is the rectangle to cover, in chart pixels. */
  const hitProps = React.useCallback((d: ChartDatum, box: {x: number; y: number; w: number; h: number}) => ({
    key: `${d.seriesIndex ?? 0}-${d.index ?? 0}`,
    onPressIn: () => show(d, box.x + box.w / 2, box.y),
    onPressOut: () => { hide(); onSelect?.(d); },
    onPointerEnter: () => show(d, box.x + box.w / 2, box.y),
    onPointerLeave: hide,
    onFocus: () => show(d, box.x + box.w / 2, box.y),
    onBlur: hide,
    accessibilityRole: 'button' as const,
    accessibilityLabel: describe(d),
    // A minimum of 24 in each axis: WCAG 2.5.8's target size, and the smallest a chart mark can be and
    // still be hit. Charts pass their real slot when it is larger.
    style: [styles.hit, {left: box.x, top: box.y, width: Math.max(24, box.w), height: Math.max(24, box.h)}],
  }), [show, hide, onSelect, describe]);

  return {active, hitProps, describe, hide, interactive: !!onSelect};
}

/** The tooltip surface. Render it after the marks so it sits above them. */
export function ChartTooltip({active, describe, width = 0}: {active: {d: ChartDatum; x: number; y: number} | null; describe: (d: ChartDatum) => string; width?: number}) {
  const {colors, shape, typescale, elevation} = useTheme();
  if (!active) return null;
  const text = describe(active.d);
  // Flip to the left of the mark when it would otherwise run off the right edge.
  const estimated = Math.min(220, 12 + text.length * 6.6);
  const left = width && active.x + estimated > width ? Math.max(0, active.x - estimated) : active.x;
  return (
    <View pointerEvents="none" style={[styles.tip, elevation.level2, {
      left, top: Math.max(0, active.y - 40), backgroundColor: colors.inverseSurface, borderRadius: shape.small,
    }]}>
      <Text style={[typescale.labelMedium, {color: colors.inverseOnSurface}]}>{text}</Text>
    </View>
  );
}

/**
 * The layer the hit targets live in. Absolutely positioned over the SVG, and `box-none` so the areas
 * BETWEEN targets stay transparent to touch — otherwise a chart would swallow a scroll gesture that
 * happened to start on it.
 */
export function ChartHitLayer({children}: {children?: React.ReactNode}) {
  return <View pointerEvents="box-none" style={styles.layer}>{children}</View>;
}

/** One hit target. Separate so a chart never has to know how the press/hover/focus wiring works. */
export function ChartHit(props: Record<string, unknown>) {
  return <Pressable {...props} />;
}
