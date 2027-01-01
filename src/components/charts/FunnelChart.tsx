import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, XAxisLabels, labelTextWidth, useLabelFace} from './ChartAxis';
import T from './chartText';
import {Svg, Path, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

/**
 * Flow and composition — funnel, waterfall, sankey, treemap.
 *
 * These four answer "where did it go" rather than "how much". They share one rule: the geometry must be
 * proportional to the value, because in each of them AREA or WIDTH is the whole message. A funnel drawn
 * as evenly-spaced trapezoids, which many libraries ship, encodes nothing.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface FunnelStage { label?: string; value: number; }
export interface FunnelChartProps {
  stages?: FunnelStage[];
  height?: number;
  showRate?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Funnel — stage-to-stage conversion. Width is proportional to the value, and the drop between stages
 * is labelled as a percentage of the PREVIOUS stage, which is the number a funnel exists to show.
 *
 * The label sits OUTSIDE the bar, on the card, and that is a correctness fix rather than a layout
 * preference. It used to be an overlay centred across the whole row in `onSurface`, which measured
 * 3.30–3.66:1 over the bar fills — under 4.5 for a 14px label — and, worse, was WIDER than the bars it
 * covered: "Trials 1450 · 45%" is 120px over a 38px bar, so each string crossed two backgrounds and no
 * single colour could fix it. A funnel's late stages are narrow BY CONSTRUCTION, so any inside-the-bar
 * label is guaranteed to fail at the bottom of the funnel, which is the part being read most closely.
 */
export function FunnelChart({stages = [], height = 220, showRate = true, title, emptyText = 'No data to show', accessibilityLabel, style}: FunnelChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  if (!stages.some(s => s.value > 0)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const top = stages[0]?.value || 1;
  /* Rows never get shorter than their two text lines, or the label of one stage prints over the next. */
  const rowH = Math.max(44, height / Math.max(1, stages.length));
  const labelW = Math.max(110, Math.min(180, w * 0.45));
  const barArea = Math.max(0, w - labelW);
  /* Conversion from the previous stage. After an empty stage there is none: dividing by a stand-in 1 printed a
     stage's own value as its rate ("500%"). */
  const rate = (i: number) => {
    const prev = stages[i - 1]?.value ?? 0;
    return prev > 0 ? Math.round(((stages[i]?.value ?? 0) / prev) * 100) : null;
  };
  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Funnel'}. ` + stages.map((s, i) =>
        `${s.label || 'stage ' + (i + 1)}: ${s.value}` + (i ? (rate(i) == null ? `, no rate, previous stage is ${stages[i - 1]?.value ?? 0}` : `, ${rate(i)} percent of previous`) : '')).join('. ') + '.'}>
      {stages.map((s, i) => {
        const frac = Math.max(0, s.value) / top;
        const bw = Math.max(3, frac * barArea);
        return (
          <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
            <View style={{width: labelW, paddingRight: 10}}>
              <Text style={[typescale.labelLarge, {color: colors.onSurface}]} numberOfLines={1}>{s.label}</Text>
              <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>
                {s.value}{showRate && i ? '  ·  ' + (rate(i) == null ? '–' : rate(i) + '%') : ''}
              </Text>
            </View>
            {barArea > 0 ? (
              <Svg width={barArea} height={Math.max(6, rowH - 8)}>
                <Rect x={(barArea - bw) / 2} y={0} width={bw} height={Math.max(6, rowH - 8)} rx={shape.small}
                  fill={U.seriesColor(colors, i)} fillOpacity={0.9} />
              </Svg>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export interface WaterfallStep { label?: string; value: number; total?: boolean; }
export interface WaterfallChartProps {
  steps?: WaterfallStep[];
  height?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Waterfall — how a starting figure becomes an ending one. Rises take `tertiary`, falls take `error`,
 * and a step marked `total` is drawn from the baseline in `primary` rather than floating, because a
 * subtotal is a level and not a change.
 */
export function WaterfallChart({steps = [], height = 200, labels = [], title, emptyText = 'No data to show', accessibilityLabel, style}: WaterfallChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 40, padR = 8, padT = 10, padB = labels.length ? 20 : 8;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  let run = 0; const bars: {from: number; to: number; v: number; total?: boolean}[] = [];
  for (const s of steps) {
    if (s.total) { bars.push({from: 0, to: run, v: run, total: true}); }
    else { bars.push({from: run, to: run + s.value, v: s.value}); run += s.value; }
  }
  const lo = Math.min(0, ...bars.map(b => Math.min(b.from, b.to)));
  const hi = Math.max(1, ...bars.map(b => Math.max(b.from, b.to)));
  const sy = U.scale(lo, hi, padT + ih, padT);
  const slot = iw / Math.max(1, bars.length);
  const bw = slot * 0.62;

  if (!steps.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      /* A total step reads the running total its bar draws, not the `value` the caller left on it. */
      accessibilityLabel={accessibilityLabel || `${title || 'Waterfall'}. ` + steps.map((s, i) =>
        `${s.label || 'step'}: ${s.total ? 'total ' + bars[i]?.v : (s.value >= 0 ? 'up ' : 'down ') + Math.abs(s.value)}`).join('. ') + `. Ends at ${run}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <SvgLine x1={padL} y1={sy(0)} x2={padL + iw} y2={sy(0)} stroke={colors.outlineVariant} strokeWidth={1} />
          {bars.map((b, i) => {
            const y0 = sy(b.from), y1 = sy(b.to);
            const c = b.total ? colors.primary : b.v >= 0 ? colors.tertiary : colors.error;
            return <Rect key={i} x={padL + slot * i + (slot - bw) / 2} y={Math.min(y0, y1)}
              width={bw} height={Math.max(2, Math.abs(y1 - y0))} rx={shape.extraSmall ?? 4} fill={c} />;
          })}
        </Svg>
      ) : null}
      {labels.length && w > 0 ? (
        /* Under its bar: the row used to span the whole width while the bars start after the gutter. */
        <XAxisLabels labels={labels} plotWidth={iw} pitch={slot} xAt={i => padL + slot * i + slot / 2} containerWidth={w} />
      ) : null}
    </View>
  );
}

export interface SankeyLink { from: string; to: string; value: number; }
export interface SankeyChartProps {
  links?: SankeyLink[];
  height?: number;
  nodeWidth?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Sankey — flows between two columns of nodes.
 *
 * Deliberately two columns, not an arbitrary graph: a general Sankey needs a layer-assignment and
 * crossing-minimisation pass, which is a solver rather than a component, and the two-column case
 * (source → destination) covers most product use. Ribbon thickness is the value; nodes are stacked in
 * descending order so the largest flows read first.
 */
export function SankeyChart({links = [], height = 220, nodeWidth = 12, title, emptyText = 'No data to show', accessibilityLabel, style}: SankeyChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const sources = [...new Set(links.map(l => l.from))];
  const targets = [...new Set(links.map(l => l.to))];
  const sum = (k: string, side: 'from' | 'to') => links.filter(l => l[side] === k).reduce((s, l) => s + l.value, 0);
  const total = links.reduce((s, l) => s + l.value, 0) || 1;
  /* Gaps of 8px, shrunk when there are so many nodes that they would take more than half the height: past the
     whole height the scale below went negative, flattening every node to its floor. */
  const gaps = Math.max(0, Math.max(sources.length, targets.length) - 1);
  const gap = gaps ? Math.min(8, height / 2 / gaps) : 8;
  /* One value-to-height scale for both columns and the ribbons, set by the column with more gaps. Each column
     used its own, while the ribbons used the taller column's, so ribbons fell short of the nodes they leave.
     The column with fewer nodes is centred. */
  const k = (height - gap * gaps) / total;
  const spanFor = (keys: string[], side: 'from' | 'to') => {
    const used = keys.reduce((s, key) => s + sum(key, side) * k, 0) + gap * Math.max(0, keys.length - 1);
    let y = (height - used) / 2; const out: Record<string, {y0: number; y1: number; cursor: number}> = {};
    for (const key of keys) { const h = sum(key, side) * k; out[key] = {y0: y, y1: y + h, cursor: y}; y += h + gap; }
    return out;
  };
  const L = spanFor(sources, 'from'), R = spanFor(targets, 'to');
  const x0 = 0, x1 = Math.max(0, w - nodeWidth);

  if (!links.some(l => l.value > 0)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Sankey diagram'}. ` + links.map(l => `${l.from} to ${l.to}: ${l.value}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {[...links].sort((a, b) => b.value - a.value).map((l, i) => {
            const a = L[l.from], b = R[l.to];
            if (!a || !b) return null;
            const th = l.value * k;
            const ay = a.cursor, by = b.cursor;
            a.cursor += th; b.cursor += th;
            const xm = (x0 + nodeWidth + x1) / 2;
            const d = `M${x0 + nodeWidth} ${ay} C${xm} ${ay} ${xm} ${by} ${x1} ${by}`
              + ` L${x1} ${by + th} C${xm} ${by + th} ${xm} ${ay + th} ${x0 + nodeWidth} ${ay + th} Z`;
            return <Path key={i} d={d} fill={U.seriesColor(colors, sources.indexOf(l.from))} fillOpacity={0.32} />;
          })}
          {sources.map((k, i) => { const n = L[k]; return n ? <Rect key={'s' + i} x={x0} y={n.y0} width={nodeWidth} height={Math.max(2, n.y1 - n.y0)} rx={3} fill={U.seriesColor(colors, i)} /> : null; })}
          {targets.map((k, i) => { const n = R[k]; return n ? <Rect key={'t' + i} x={x1} y={n.y0} width={nodeWidth} height={Math.max(2, n.y1 - n.y0)} rx={3} fill={colors.onSurfaceVariant} /> : null; })}
        </Svg>
      ) : null}
    </View>
  );
}

export interface TreemapNode { label?: string; value: number; }
export interface TreemapChartProps {
  nodes?: TreemapNode[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Treemap — part-to-whole where there are too many parts for a donut.
 * Squarified layout: slices are chosen to keep rectangles near-square, because long thin rectangles of
 * equal area look unequal and defeat the point of encoding by area.
 */
export function TreemapChart({nodes = [], height = 220, title, emptyText = 'No data to show', accessibilityLabel, style}: TreemapChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const sorted = [...nodes].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, n) => s + Math.max(0, n.value), 0) || 1;

  const rects: {x: number; y: number; w: number; h: number; n: TreemapNode; i: number}[] = [];
  if (w > 0 && sorted.length) {
    let x = 0, y = 0, availW = w, availH = height, idx = 0;
    let remaining = [...sorted];
    while (remaining.length) {
      const horizontal = availW >= availH;
      const span = horizontal ? availH : availW;
      // take as many as keep the aspect ratio reasonable
      let take = 1;
      const areaOf = (arr: TreemapNode[]) => arr.reduce((s, n) => s + Math.max(0, n.value), 0) / total * (w * height);
      while (take < remaining.length) {
        const a = areaOf(remaining.slice(0, take)), b = areaOf(remaining.slice(0, take + 1));
        const thick = a / span, thickB = b / span;
        const worst = Math.max(...remaining.slice(0, take).map(n => {
          const len = (Math.max(0, n.value) / total * (w * height)) / thick; return Math.max(len / thick, thick / len);
        }));
        const worstB = Math.max(...remaining.slice(0, take + 1).map(n => {
          const len = (Math.max(0, n.value) / total * (w * height)) / thickB; return Math.max(len / thickB, thickB / len);
        }));
        if (worstB > worst) break;
        take++;
      }
      const row = remaining.slice(0, take);
      const rowArea = areaOf(row);
      const thick = Math.min(horizontal ? availW : availH, rowArea / span);
      let off = 0;
      for (const n of row) {
        const len = span * (Math.max(0, n.value) / (row.reduce((s, m) => s + Math.max(0, m.value), 0) || 1));
        rects.push(horizontal
          ? {x, y: y + off, w: thick, h: len, n, i: idx}
          : {x: x + off, y, w: len, h: thick, n, i: idx});
        off += len; idx++;
      }
      if (horizontal) { x += thick; availW -= thick; } else { y += thick; availH -= thick; }
      remaining = remaining.slice(take);
      if (availW <= 1 || availH <= 1) break;
    }
  }

  if (!nodes.some(n => n.value > 0)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Treemap'}. ` + sorted.map(n =>
        `${n.label || 'item'}: ${n.value}, ${Math.round((n.value / total) * 100)} percent`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {rects.map((r, i) => (
            <Rect key={i} x={r.x + 1} y={r.y + 1} width={Math.max(0, r.w - 2)} height={Math.max(0, r.h - 2)} rx={6}
              fill={U.seriesColor(colors, r.i)} fillOpacity={0.85} />
          ))}
        </Svg>
      ) : null}
      {/* Each cell is named, so identity is not colour alone. A label that would not fit its cell (measured with
          `labelTextWidth`) is left out rather than cut; the summary still names every item. */}
      {w > 0 ? rects.map((r, i) => {
        const label = r.n.label;
        const boxW = r.w - 2 - 8;
        if (!label || r.h - 2 < 20 || boxW < labelTextWidth(label, face) + 4) return null;
        const fill = U.seriesColor(colors, r.i);
        const color = T.readableOn(T.blend(fill, colors.surface, 0.85), [colors.onSurface, colors.surface]);
        return (
          <Text key={'l' + i} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {position: 'absolute', left: r.x + 1 + 4, top: r.y + 1 + 4, width: boxW, color}]}>
            {label}
          </Text>
        );
      }) : null}
    </View>
  );
}
