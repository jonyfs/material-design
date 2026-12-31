import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, labelTextWidth, useLabelFace} from './ChartAxis';
import {Svg, Path, Circle, Rect, G} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {packCircles} from './packCircles';

/**
 * Hierarchy and text shapes — circle pack, icicle, word cloud, activity rings, spiral.
 *
 * Treemap and sunburst are here already. These add the two remaining hierarchy layouts, the one encoding
 * that uses type size as a quantity, and two radial forms for cyclical data.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface PackNode { label?: string; value: number; }
export interface CirclePackChartProps {
  nodes?: PackNode[];
  size?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Circle pack — part-to-whole as nested circles.
 *
 * Area is the value, so radius scales by √value, the same correction the bubble chart makes. Chosen over
 * a treemap when the point is that items are DISCRETE — circles read as separate objects where adjacent
 * rectangles read as one surface — at the cost of the gaps between them, which encode nothing. Placement
 * is largest-first in a spiral, deterministic so the same data always packs identically.
 */
export function CirclePackChart({nodes = [], size = 200, title, emptyText = 'No data to show', accessibilityLabel, style}: CirclePackChartProps) {
  const {colors} = useTheme();
  /* The spiral layout (and the shrink loop that retries it until every node fits) is the costly part, so it
     runs when the nodes or the size change, not on every render. Above the early return: hooks keep their order. */
  const placed = React.useMemo(() => packCircles(nodes, size), [nodes, size]);
  if (!nodes.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const sorted = [...nodes].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, n) => s + Math.max(0, n.value), 0) || 1;

  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Circle pack'}. ` + sorted.map(n =>
        `${n.label || 'item'}: ${n.value}, ${Math.round((n.value / total) * 100)} percent`).join(', ') + '.'}>
      <Svg width={size} height={size}>
        {placed.map(p => (
          <Circle key={p.i} cx={p.x} cy={p.y} r={p.r} fill={U.seriesColor(colors, p.i)} fillOpacity={0.85} />
        ))}
      </Svg>
    </View>
  );
}

export interface IcicleNode { label?: string; value?: number; children?: IcicleNode[]; }
export interface IcicleChartProps {
  root?: IcicleNode;
  height?: number;
  depth?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Icicle — a hierarchy as stacked horizontal bands, one row per level.
 *
 * The rectangular sunburst, and the more readable of the two: a band's WIDTH is directly comparable to any
 * other band's, where two arcs at different radii are not. Depth reads top-to-bottom, which is also why
 * labels fit here and not in a sunburst. Parent values are summed from children rather than trusted.
 */
export function IcicleChart({root, height = 180, depth = 3, title, emptyText = 'No data to show', accessibilityLabel, style}: IcicleChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const rowH = height / Math.max(1, depth);

  const total = (n?: IcicleNode): number => {
    if (!n) return 0;
    if (n.children?.length) return n.children.reduce((s, c) => s + total(c), 0);
    return Math.max(0, n.value || 0);
  };
  const grand = total(root) || 1;

  const bands: {x: number; w: number; d: number; label?: string | undefined; ci: number}[] = [];
  let colourIdx = 0;
  const walk = (node: IcicleNode, d: number, x0: number, x1: number, inherited?: number) => {
    if (d >= depth) return;
    const ci = inherited ?? colourIdx++;
    bands.push({x: x0, w: x1 - x0, d, label: node.label, ci});
    const kids = node.children || [];
    const sum = kids.reduce((s, k) => s + total(k), 0) || 1;
    let x = x0;
    for (const k of kids) {
      const span = (total(k) / sum) * (x1 - x0);
      walk(k, d + 1, x, x + span, d === 0 ? undefined : ci);
      x += span;
    }
  };
  if (root && w > 0) {
    let x = 0;
    for (const k of root.children || []) {
      const span = (total(k) / grand) * w;
      walk(k, 0, x, x + span);
      x += span;
    }
  }

  if (!root) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Icicle chart'}. ` + (root?.children || []).map(k =>
        `${k.label || 'branch'}: ${Math.round((total(k) / grand) * 100)} percent`).join(', ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {bands.map((b, i) => (
            <Rect key={i} x={b.x + 0.5} y={b.d * rowH + 0.5} width={Math.max(0.5, b.w - 1)} height={Math.max(1, rowH - 1)}
              rx={4} fill={U.seriesColor(colors, b.ci)} fillOpacity={1 - b.d * 0.22} />
          ))}
        </Svg>
      ) : null}
      {/* Only bands wide enough for the text get a label — a clipped word is worse than none. */}
      {bands.filter(b => b.w > 44 && b.label).map((b, i) => (
        <Text key={i} numberOfLines={1} pointerEvents="none"
          style={[typescale.labelSmall, {position: 'absolute', left: b.x + 5, top: b.d * rowH + rowH / 2 - 8,
            width: b.w - 10, color: T.readableOn(T.blend(U.seriesColor(colors, b.ci), colors.surface, 1 - b.d * 0.22), [colors.onSurface, colors.surface])}]}>{b.label}</Text>
      ))}
    </View>
  );
}

export interface WordCloudWord { text: string; value: number; }
export interface WordCloudChartProps {
  words?: WordCloudWord[];
  height?: number;
  minSize?: number;
  maxSize?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Word cloud — frequency as type size.
 *
 * Worth stating plainly: this is the least accurate encoding in the family. Type size is judged poorly,
 * long words occupy more area than short ones at the same size, and placement carries no meaning — a
 * ranked bar chart beats it on every measure except one, which is that people read it. It is here for
 * that reason, with two guardrails: size maps to √value so AREA rather than height tracks frequency, and
 * every word is listed with its number in the accessible summary, in rank order, so the data is available
 * exactly rather than only impressionistically. The floor is 11px, the system's smallest token.
 */
export function WordCloudChart({words = [], height = 180, minSize = 11, maxSize = 34, title, emptyText = 'No data to show', accessibilityLabel, style}: WordCloudChartProps) {
  const {colors} = useTheme();
  const [w, setW] = React.useState(0);
  const sorted = [...words].sort((a, b) => b.value - a.value);
  const hi = Math.max(1, ...sorted.map(x => x.value));
  const sizeOf = (v: number) => minSize + Math.sqrt(Math.max(0, v) / hi) * (maxSize - minSize);

  if (!words.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
      justifyContent: 'center', gap: 8}, style]}
      onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Word frequencies'}, most to least: ` +
        sorted.map(x => `${x.text} ${x.value}`).join(', ') + '.'}>
      {sorted.map((x, i) => (
        <Text key={i} style={{fontSize: sizeOf(x.value), lineHeight: sizeOf(x.value) * 1.15,
          fontFamily: 'var(--md-ref-typeface-brand)', color: U.seriesColor(colors, i % 6)}}>{x.text}</Text>
      ))}
    </View>
  );
}

export interface ActivityRing { label?: string; value: number; max?: number; }
export interface ActivityRingsChartProps {
  rings?: ActivityRing[];
  size?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Activity rings — closed loops, one per goal.
 *
 * Distinct from `RadialBarChart`: those are open 270° arcs for COMPARING metrics, these are full circles
 * for CLOSING them, where the reading is binary-ish — done or not. A ring past 100% is drawn closed (it does not
 * lap itself), and the legend prints the real percentage, so 150% reads as "150%" next to a full ring. Each ring keeps its own
 * `max`, because three goals in different units do not share a scale.
 */
export function ActivityRingsChart({rings = [], size = 160, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: ActivityRingsChartProps) {
  const {colors, typescale} = useTheme();
  const cx = size / 2, cy = size / 2;
  const band = (size / 2 - 6) / Math.max(1, rings.length);
  const th = Math.max(6, band * 0.66);

  if (!rings.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', gap: 12}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Activity rings'}. ` + rings.map(r =>
        `${r.label || 'goal'}: ${r.value}${unit} of ${r.max ?? 100}${unit}, ${Math.round((r.value / (r.max ?? 100)) * 100)} percent`).join('. ') + '.'}>
      <Svg width={size} height={size}>
        {rings.map((r, i) => {
          const rOuter = size / 2 - 6 - band * i, rInner = rOuter - th;
          const frac = Math.min(1, Math.max(0, r.value / (r.max ?? 100)));
          return (
            <G key={i}>
              <Path d={U.arcPath(cx, cy, rOuter, rInner, 0, Math.PI * 1.999)} fill={U.seriesColor(colors, i)} fillOpacity={0.18} />
              {frac > 0 ? (
                <Path d={U.arcPath(cx, cy, rOuter, rInner, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.9999, frac))}
                  fill={U.seriesColor(colors, i)} />
              ) : null}
            </G>
          );
        })}
      </Svg>
      <View>
        {rings.map((r, i) => (
          <View key={i} style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4}}>
            <View style={{width: 9, height: 9, borderRadius: 5, backgroundColor: U.seriesColor(colors, i)}} />
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{r.label}</Text>
            <Text style={[typescale.labelSmall, {color: colors.onSurface}]}>{Math.round((r.value / (r.max ?? 100)) * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export interface SpiralChartProps {
  data?: number[];
  size?: number;
  turns?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Spiral — a long cyclical series wound inward, so each turn is one cycle.
 *
 * Its use is comparing the same phase across many cycles: months of several years land on the same
 * radius, so seasonality shows as a radial pattern that a flat line chart spreads across its whole width.
 * The price is that magnitude sits on band thickness, which is judged worse than height — so this is for
 * spotting a cycle, and a line chart is for reading a value.
 */
export function SpiralChart({data = [], size = 200, turns = 3, labels = [], title, emptyText = 'No data to show', accessibilityLabel, style}: SpiralChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const cx = size / 2, cy = size / 2;
  /* `labels` name the phases of one cycle (months, weekdays) around the rim, so the same phase lines up on
     every turn; the spiral gives up a band of its radius for them. Each label box is sized from its own text
     (a fixed 28dp box cut "January" to "Ja…") and grows away from the spiral: rightward on the right, leftward
     on the left, centred at top and bottom. The band is the room the widest of them needs along its spoke. */
  const labelH = 14;
  const phase = (i: number) => -Math.PI / 2 + (i / Math.max(1, labels.length)) * Math.PI * 2;
  const widthOf = (l: string) => Math.min(size * 0.4, Math.max(20, labelTextWidth(l, face) + 8));
  const band = labels.length ? Math.min(size * 0.3, labels.reduce((m, l, i) => {
    const cos = Math.abs(Math.cos(phase(i)));
    return Math.max(m, cos > 0.3 ? widthOf(l) * cos : labelH);
  }, labelH) + 2) : 0;
  const rMax = Math.max(size * 0.15, size / 2 - 4 - band), rMin = rMax * 0.28;
  const hi = Math.max(1, ...data);
  const n = data.length || 1;

  if (!data.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Spiral chart'}. ${n} points over ${turns} cycles, peak ${hi}.`}>
      <Svg width={size} height={size}>
        {data.map((v, i) => {
          const t = i / n;
          const a0 = -Math.PI / 2 + t * Math.PI * 2 * turns;
          const a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2 * turns;
          const rBase = rMax - t * (rMax - rMin);
          const th = 3 + (Math.max(0, v) / hi) * ((rMax - rMin) / turns - 4);
          /* Turns are an ORDER (first cycle to last), so one role with opacity rising toward the latest turn,
             not a categorical colour per turn, which put the fourth turn in `error`. */
          const turn = Math.min(turns - 1, Math.floor(t * turns));
          return <Path key={i} d={U.arcPath(cx, cy, rBase, rBase - th, a0, a1 + 0.002)}
            fill={colors.primary} fillOpacity={0.45 + (0.5 * turn) / Math.max(1, turns - 1)} />;
        })}
      </Svg>
      {labels.map((l, i) => {
        const a = phase(i), labelW = widthOf(l);
        const cos = Math.cos(a), sin = Math.sin(a);
        // The label's anchor sits just outside the spiral, on the spoke of its phase.
        const ax = cx + (rMax + 3) * cos, ay = cy + (rMax + 3 + labelH / 2) * sin;
        const side = cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center';
        const left = side === 'left' ? ax : side === 'right' ? ax - labelW : ax - labelW / 2;
        return (
          <Text key={i} numberOfLines={1} pointerEvents="none" style={[typescale.labelSmall, {position: 'absolute',
            width: labelW, height: labelH, lineHeight: labelH, left: Math.max(0, Math.min(size - labelW, left)),
            top: Math.max(0, Math.min(size - labelH, ay - labelH / 2)), textAlign: side === 'center' ? 'center' : side,
            color: colors.onSurfaceVariant}]}>{l}</Text>
        );
      })}
    </View>
  );
}
