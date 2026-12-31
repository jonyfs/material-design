import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import T from './chartText';

type LabelFont = NonNullable<Parameters<typeof T.labelWidth>[1]>;

/**
 * The interaction layer every chart shares: a tooltip, a selection callback, and a hit target per mark.
 *
 * FOUR THINGS DECIDED HERE, because deciding them once is the only way every chart can behave the same.
 * No chart wires these in yet: they are the building blocks, exported for a caller's own overlay, and
 * the charts themselves still expose their data through the accessible summary only.
 *
 * 1. PRESS-IN SHOWS, PRESS ACTIVATES. React Native has no hover, so a tooltip cannot be a hover
 *    affordance and a tap cannot mean both "tell me" and "take me there". Pressing a mark shows its
 *    tooltip; completing the press (a tap, Enter or Space) fires `onSelect`, and a press that ends as a
 *    scroll only hides the tooltip. On the web `onPointerEnter` also shows the tooltip, so a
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
 *
 * 5. THE CALLER SAYS HOW MUCH ROOM A TARGET HAS. A target grows to 48dp only up to the `room` passed to
 *    `hitProps`. Marks that sit closer than 48dp apart (bars or cells that touch, dense points) must pass their
 *    pitch as `room.maxW` / `room.maxH`, or neighbouring targets overlap and a press lands on the wrong datum.
 */
export interface ChartDatum {
  seriesIndex?: number;
  seriesLabel?: string;
  index?: number;
  label?: string;
  value?: number;
  extra?: Record<string, unknown>;
}

/** Smallest hit target per axis, in dp: the M3 touch-target minimum the rest of the library uses. */
const MIN_TARGET = 48;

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

  /** Props for one hit target. `box` is the rectangle to cover, in chart pixels. No `key`: React warns when a
   *  key arrives inside a spread, so the caller passes its own on `<ChartHit key=… {...hitProps(…)} />`.
   *  `room` caps the growth when marks sit closer than 48dp apart (slots that touch pass their pitch): grown
   *  past it, a target covers its neighbour and a tap on one mark selects the next. */
  const hitProps = React.useCallback((d: ChartDatum, box: {x: number; y: number; w: number; h: number}, room: {maxW?: number; maxH?: number} = {}) => {
    // 48dp in each axis, M3's minimum touch target, grown evenly around the mark so it stays centred on it.
    const w = Math.max(box.w, Math.min(MIN_TARGET, room.maxW ?? MIN_TARGET));
    const h = Math.max(box.h, Math.min(MIN_TARGET, room.maxH ?? MIN_TARGET));
    return {
    onPressIn: () => show(d, box.x + box.w / 2, box.y),
    // Selection is the press itself (pointer, Enter or Space). A bare press-out also ends a scroll that started on
    // a mark, so it only hides the tooltip.
    onPress: () => onSelect?.(d),
    onPressOut: hide,
    onPointerEnter: () => show(d, box.x + box.w / 2, box.y),
    onPointerLeave: hide,
    onFocus: () => show(d, box.x + box.w / 2, box.y),
    onBlur: hide,
    accessibilityRole: 'button' as const,
    accessibilityLabel: describe(d),
    style: [styles.hit, {left: box.x - (w - box.w) / 2, top: box.y - (h - box.h) / 2, width: w, height: h}],
    };
  }, [show, hide, onSelect, describe]);

  return {active, hitProps, describe, hide, interactive: !!onSelect};
}

/** The tooltip surface. Render it after the marks so it sits above them. */
export function ChartTooltip({active, describe, width = 0}: {active: {d: ChartDatum; x: number; y: number} | null; describe: (d: ChartDatum) => string; width?: number}) {
  const {colors, shape, typescale, elevation} = useTheme();
  if (!active) return null;
  const text = describe(active.d);
  // Flip to the left of the mark when it would otherwise run off the right edge.
  /* Measured in the type it is drawn in: capitals or a larger `labelMedium` are wider than any per-character guess. */
  const {fontSize, letterSpacing, fontWeight, fontFamily, textTransform} = typescale.labelMedium as LabelFont;
  const measured = T.labelWidth(text, {fontWeight: String(fontWeight), textTransform, ...(fontSize ? {fontSize} : {}),
    ...(letterSpacing != null ? {letterSpacing} : {}), ...(fontFamily ? {fontFamily} : {})});
  const estimated = Math.min(220, 12 + Math.max(text.length * 6.6, measured));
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
