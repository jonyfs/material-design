import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, YAxisLabels, XAxisLabels, LABEL_CHAR_W, useLabelFace, type LabelFace} from './ChartAxis';
import {Svg, Circle, Path, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';

/** Width of a y gutter that fits these tick labels (at least `min`). */
const gutterFor = (ticks: number[], face: LabelFace, min = 28) => Math.max(min, T.tickLabelWidth(T.formatTicks(ticks), LABEL_CHAR_W, face));
/** Raw min and max of finite values, for the accessible name (the axis domain is padded). */
const rawRange = (v: number[]) => [Math.min(...v), Math.max(...v)] as const;

/**
 * Correlation and distribution — the four charts that answer "how are these spread out", which the
 * line/bar/donut set cannot.
 *
 * Scatter and bubble encode with POSITION first and size second, never size alone: area is judged
 * badly by eye, so a bubble's radius scales by the square root of the value. Skipping that is the
 * classic bubble-chart error and it exaggerates large values by the square.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface ScatterPoint { x: number; y: number; r?: number; label?: string; }
export interface ScatterChartProps {
  series?: {label?: string; points: ScatterPoint[]}[];
  height?: number;
  grid?: boolean;
  bubble?: boolean;
  maxRadius?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export function ScatterChart({series = [], height = 200, grid = true, bubble = false, maxRadius = 18, title, emptyText = 'No data to show', accessibilityLabel, style}: ScatterChartProps) {
  const {colors} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  /* A point with a missing coordinate cannot be placed: it is left out rather than drawn at NaN. */
  const drawn = series.map(s => s.points.filter(p => U.isNum(p.x) && U.isNum(p.y)));
  if (!drawn.some(d => d.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const all = drawn.flat();
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  /* Position is not a proportion, so the domain fits the data: zero forced in squeezed 1000..1010 into a sliver. */
  const [x0, x1] = U.paddedDomain(xs), [y0, y1] = U.paddedDomain(ys);
  const yTicks = U.ticks(y0, y1, 4), xTicks = U.ticks(x0, x1, 4);
  const padL = gutterFor(yTicks, face), padR = 10, padT = 10, padB = 4;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  /* A negative or missing size is no size: the floor radius, never the NaN of a negative square root. */
  const size = (v?: number) => (U.isNum(v) ? Math.max(0, v as number) : 1);
  const rMax = Math.max(...all.map(p => size(p.r)), 1);
  // √ scaling: a bubble's AREA should track the value, and area goes as r².
  const rad = (v?: number) => 4 + Math.sqrt(size(v) / rMax) * (maxRadius - 4);
  /* Bubbles at the edge of the data used to be cut: the 5% domain padding knows nothing of radius. Each end of
     each axis is inset by what the bubbles near it need (radius plus half the stroke), so every bubble fits
     whole; one big bubble in the middle no longer takes range from every edge. */
  const insets = (vs: number[], lo: number, hi: number, len: number): [number, number] => (bubble
    ? U.edgeInsets(all.map((p, i) => ({t: ((vs[i] as number) - lo) / (hi - lo), r: rad(p.r) + 1})), len) : [0, 0]);
  const [inL, inR] = insets(xs, x0, x1, iw), [inB, inT] = insets(ys, y0, y1, ih);
  const sx = U.scale(x0, x1, padL + inL, padL + iw - inR), sy = U.scale(y0, y1, padT + ih - inB, padT + inT);
  const [rx0, rx1] = rawRange(xs), [ry0, ry1] = rawRange(ys);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Scatter plot'}. ${all.length} points, x from ${rx0} to ${rx1}, y from ${ry0} to ${ry1}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {grid ? <G>{yTicks.map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}</G> : null}
          {drawn.map((pts, si) => (
            <G key={si}>{pts.map((p, i) => (
              <Circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={bubble ? rad(p.r) : 4}
                fill={U.seriesColor(colors, si)} fillOpacity={bubble ? 0.55 : 1}
                stroke={bubble ? U.seriesColor(colors, si) : colors.surface} strokeWidth={bubble ? 1.5 : 1} />
            ))}</G>
          ))}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      {w > 0 ? <XAxisLabels labels={T.formatTicks(xTicks)} xAt={i => sx(xTicks[i] ?? x0)} plotWidth={iw}
        pitch={xTicks.length > 1 ? sx(xTicks[1] ?? x1) - sx(xTicks[0] ?? x0) : iw} containerWidth={w} /> : null}
    </View>
  );
}

/** Bubble chart — scatter with a third variable on radius. */
export function BubbleChart(p: ScatterChartProps) { return <ScatterChart {...p} bubble />; }

/**
 * Histogram — frequency of a continuous variable, binned.
 *
 * Bars touch, unlike a bar chart's, because the x axis is continuous: a gap would imply the values
 * between two bins cannot occur. That single visual difference is what distinguishes a histogram from
 * a bar chart, and getting it wrong misstates the data type.
 */
export interface HistogramChartProps {
  data?: number[];
  bins?: number;
  height?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  /** Text shown when there are no values. */
  emptyText?: string;
  accessibilityLabel?: string;
  style?: object;
}

export function HistogramChart({data = [], bins = 12, height = 180, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: HistogramChartProps) {
  const {colors, shape} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  /* A missing value is not an observation: NaN used to index a bin named "NaN" and vanish from the counts. */
  const values = data.filter(U.isNum);
  if (!values.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  /* The bins span the data, not zero to the data: with 0 forced in, values 1000..1010 all fell in the last bin. */
  const [dLo, dHi] = rawRange(values);
  const [lo, hi] = dLo === dHi ? [dLo - 0.5, dHi + 0.5] : [dLo, dHi];
  const step = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of values) counts[Math.min(bins - 1, Math.floor((v - lo) / step))]++;
  const maxC = Math.max(...counts, 1);
  /* Counts are whole numbers, so the count axis only prints whole ticks. */
  const yTicks = U.ticks(0, maxC, 4).filter(t => Number.isInteger(t));
  const xTicks = U.ticks(lo, hi, 4);
  const padL = gutterFor(yTicks, face, 24), padR = 8, padT = 8, padB = 2;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const bw = iw / bins;
  const sx = U.scale(lo, hi, padL, padL + iw), sy = U.scale(0, maxC, padT + ih, padT);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Histogram'}. ${values.length} values from ${dLo} to ${dHi} in ${bins} bins, tallest bin ${maxC}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {counts.map((c, i) => {
            const h = (c / maxC) * ih;
            return <Rect key={i} x={padL + i * bw} y={padT + ih - h} width={Math.max(1, bw - 1)} height={Math.max(0, h)}
              rx={shape.extraSmall ?? 4} fill={colors[accent] || colors.primary} />;
          })}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      {w > 0 ? <XAxisLabels labels={T.formatTicks(xTicks)} xAt={i => sx(xTicks[i] ?? lo)} plotWidth={iw}
        pitch={xTicks.length > 1 ? sx(xTicks[1] ?? hi) - sx(xTicks[0] ?? lo) : iw} containerWidth={w} /> : null}
    </View>
  );
}

/**
 * Box plot — the five-number summary, for comparing distributions rather than totals.
 *
 * Outliers are drawn individually beyond the 1.5·IQR whiskers instead of stretching them, because a
 * whisker to the extreme value hides the shape of the bulk, which is the only reason to reach for this
 * chart over a bar.
 */
export interface BoxPlotGroup { label?: string; data: number[]; }
export interface BoxPlotChartProps {
  groups?: BoxPlotGroup[];
  height?: number;
  labels?: string[];
  title?: string;
  /** Text shown when no group has data. */
  emptyText?: string;
  accessibilityLabel?: string;
  style?: object;
}

export function BoxPlotChart({groups = [], height = 200, labels = [], title, emptyText = 'No data to show', accessibilityLabel, style}: BoxPlotChartProps) {
  const {colors, shape, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  // A group with no observations has no quantiles: it gets no stats (and no marks, no words in the accessible
  // name), but it keeps its slot below, so the other groups do not shift and still line up with `labels`.
  const stats = groups.map(g => {
    if (!g.data.length) return null;
    const s = [...g.data].sort((a, b) => a - b);
    const q1 = U.quantile(s, 0.25), med = U.quantile(s, 0.5), q3 = U.quantile(s, 0.75);
    const iqr = q3 - q1;
    const lowFence = q1 - 1.5 * iqr, highFence = q3 + 1.5 * iqr;
    const inliers = s.filter(v => v >= lowFence && v <= highFence);
    return {q1, med, q3, lo: Math.min(...inliers), hi: Math.max(...inliers), outliers: s.filter(v => v < lowFence || v > highFence)};
  });
  if (!stats.some(Boolean)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  /* A distribution's axis fits the data: zero forced in squeezed the boxes of 1000..1010 into flat lines. */
  const [y0, y1] = U.paddedDomain(groups.flatMap(g => g.data));
  const yTicks = U.ticks(y0, y1, 4);
  const padL = gutterFor(yTicks, face), padR = 10, padT = 10, padB = 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sy = U.scale(y0, y1, padT + ih, padT);
  const slot = iw / Math.max(1, groups.length);
  const bw = Math.min(46, slot * 0.5);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Box plot'}. ` + stats.flatMap((s, i) => s ?
        [`${groups[i]?.label || 'group ' + (i + 1)}: median ${s.med.toFixed(1)}, quartiles ${s.q1.toFixed(1)} to ${s.q3.toFixed(1)}`] : []).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {stats.map((s, i) => {
            if (!s) return null;
            const cx = padL + slot * i + slot / 2, c = U.seriesColor(colors, i);
            return (
              <G key={i}>
                <SvgLine x1={cx} y1={sy(s.hi)} x2={cx} y2={sy(s.lo)} stroke={colors.outline} strokeWidth={1.5} />
                <SvgLine x1={cx - bw / 3} y1={sy(s.hi)} x2={cx + bw / 3} y2={sy(s.hi)} stroke={colors.outline} strokeWidth={1.5} />
                <SvgLine x1={cx - bw / 3} y1={sy(s.lo)} x2={cx + bw / 3} y2={sy(s.lo)} stroke={colors.outline} strokeWidth={1.5} />
                <Rect x={cx - bw / 2} y={sy(s.q3)} width={bw} height={Math.max(1, sy(s.q1) - sy(s.q3))} rx={shape.extraSmall}
                  fill={c} fillOpacity={0.28} stroke={c} strokeWidth={1.5} />
                <SvgLine x1={cx - bw / 2} y1={sy(s.med)} x2={cx + bw / 2} y2={sy(s.med)} stroke={c} strokeWidth={2.5} />
                {s.outliers.map((o, oi) => <Circle key={oi} cx={cx} cy={sy(o)} r={2.5} fill={colors.error} />)}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      {labels.length ? (
        <View style={{flexDirection: 'row', marginTop: 4, marginLeft: padL, marginRight: padR}} pointerEvents="none">
          {labels.map((l, i) => <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, flex: 1, textAlign: 'center'}]}>{l}</Text>)}
        </View>
      ) : null}
    </View>
  );
}
