import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty} from './ChartAxis';
import {Svg, Circle, Path, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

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
  const [w, setW] = React.useState(0);
  if (!series.some(s => s.points.length)) return <View style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} /></View>;
  const padL = 38, padR = 10, padT = 10, padB = 22;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const all = series.flatMap(s => s.points);
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  const [x0, x1] = [Math.min(...xs, 0), Math.max(...xs, 1)];
  const [y0, y1] = [Math.min(...ys, 0), Math.max(...ys, 1)];
  const sx = U.scale(x0, x1, padL, padL + iw), sy = U.scale(y0, y1, padT + ih, padT);
  const rMax = Math.max(...all.map(p => p.r || 1), 1);
  // √ scaling: a bubble's AREA should track the value, and area goes as r².
  const rad = (v = 1) => 4 + Math.sqrt(v / rMax) * (maxRadius - 4);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Scatter plot'}. ${all.length} points, x from ${x0} to ${x1}, y from ${y0} to ${y1}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {grid ? <G>{U.ticks(y0, y1, 4).map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}</G> : null}
          {series.map((s, si) => (
            <G key={si}>{s.points.map((p, i) => (
              <Circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={bubble ? rad(p.r) : 4}
                fill={U.seriesColor(colors, si)} fillOpacity={bubble ? 0.55 : 1}
                stroke={bubble ? U.seriesColor(colors, si) : colors.surface} strokeWidth={bubble ? 1.5 : 1} />
            ))}</G>
          ))}
        </Svg>
      ) : null}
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
  accessibilityLabel?: string;
  style?: object;
}

export function HistogramChart({data = [], bins = 12, height = 180, accent = 'primary', title, accessibilityLabel, style}: HistogramChartProps) {
  const {colors, shape} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 34, padR = 8, padT = 8, padB = 18;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const lo = Math.min(...data, 0), hi = Math.max(...data, 1);
  const step = (hi - lo) / bins || 1;
  const counts = new Array(bins).fill(0);
  for (const v of data) counts[Math.min(bins - 1, Math.floor((v - lo) / step))]++;
  const maxC = Math.max(...counts, 1);
  const bw = iw / bins;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Histogram'}. ${data.length} values from ${lo} to ${hi} in ${bins} bins, tallest bin ${maxC}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {counts.map((c, i) => {
            const h = (c / maxC) * ih;
            return <Rect key={i} x={padL + i * bw} y={padT + ih - h} width={Math.max(1, bw - 1)} height={Math.max(0, h)}
              rx={shape.extraSmall ?? 4} fill={colors[accent] || colors.primary} />;
          })}
        </Svg>
      ) : null}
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
  const [w, setW] = React.useState(0);
  const padL = 38, padR = 10, padT = 10, padB = labels.length ? 22 : 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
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
  if (!stats.some(Boolean)) return <View style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} /></View>;
  const allV = groups.flatMap(g => g.data);
  const [y0, y1] = [Math.min(...allV, 0), Math.max(...allV, 1)];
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
      {labels.length ? (
        <View style={{flexDirection: 'row', marginTop: 4}} pointerEvents="none">
          {labels.map((l, i) => <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, flex: 1, textAlign: 'center'}]}>{l}</Text>)}
        </View>
      ) : null}
    </View>
  );
}
