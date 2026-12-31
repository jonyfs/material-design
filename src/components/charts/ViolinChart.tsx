import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, YAxisLabels, LABEL_CHAR_W, useLabelFace, useLabelLine, type LabelFace} from './ChartAxis';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';

/** Width of a y gutter that fits these tick labels. */
const gutterFor = (ticks: number[], face: LabelFace) => Math.max(28, T.tickLabelWidth(T.formatTicks(ticks), LABEL_CHAR_W, face));

/** Category labels under the slots. The row starts and ends where the plot does, so each label sits under its mark. */
function SlotLabels({labels, padL, padR}: {labels: string[]; padL: number; padR: number}) {
  const {colors, typescale} = useTheme();
  const line = useLabelLine();
  if (!labels.length) return null;
  return (
    <View style={{flexDirection: 'row', marginTop: Math.max(4, line / 2 - 2), marginLeft: padL, marginRight: padR}} pointerEvents="none">
      {labels.map((l, i) => <Text key={i} numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, flex: 1, textAlign: 'center'}]}>{l}</Text>)}
    </View>
  );
}

/**
 * Distribution shapes — violin, ridgeline, density, beeswarm, error bars.
 *
 * The box plot already here gives five numbers per group. These five give the SHAPE, which is the thing
 * five numbers hide: two distributions with identical quartiles can be unimodal and bimodal, and a box
 * plot draws them the same. Every one of them is built on the same kernel density estimate, computed
 * once here rather than five slightly different ways.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

/**
 * Gaussian KDE. Bandwidth defaults to Silverman's rule — the standard automatic choice — because a
 * hand-picked bandwidth is the single easiest way to make a distribution say whatever you want: too
 * small invents modes out of noise, too large flattens real ones away.
 */
/** The density's (x, y) pairs; `kde` builds `xs` and `ys` together, so they always have the same length. */
function densityPoints(e: {xs: number[]; ys: number[]}) {
  return e.xs.flatMap((x, k) => { const y = e.ys[k]; return y === undefined ? [] : [{x, y}]; });
}

function kde(data: number[], steps = 48, bandwidth?: number) {
  if (!data.length) return {xs: [], ys: [], max: 0};
  const n = data.length;
  const mean = data.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(data.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1)) || 1;
  const h = bandwidth || 1.06 * sd * Math.pow(n, -1 / 5);
  const lo = Math.min(...data) - h, hi = Math.max(...data) + h;
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < steps; i++) {
    const x = lo + ((hi - lo) * i) / (steps - 1);
    let y = 0;
    for (const v of data) { const z = (x - v) / h; y += Math.exp(-0.5 * z * z); }
    xs.push(x); ys.push(y / (n * h * Math.sqrt(2 * Math.PI)));
  }
  return {xs, ys, max: Math.max(...ys)};
}

export interface DistGroup { label?: string; data: number[]; }

/** Axis labels default to each group's own `label`, so one place names a group. An explicit `labels` wins. */
function groupLabels(groups: DistGroup[]): string[] {
  return groups.some(g => g.label) ? groups.map(g => g.label || '') : [];
}

export interface ViolinChartProps {
  groups?: DistGroup[];
  height?: number;
  /** Axis labels under each group. Defaults to the groups' own `label`. */
  labels?: string[];
  showMedian?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Violin — a mirrored density per group, so width at any height is how many observations sit there.
 * The median line stays, because a violin without one shows shape and loses the summary a reader needs
 * to compare groups at a glance.
 */
export function ViolinChart({groups = [], height = 200, labels: labelsProp, showMedian = true, title, emptyText = 'No data to show', accessibilityLabel, style}: ViolinChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const labels = labelsProp ?? groupLabels(groups);
  const [w, setW] = React.useState(0);
  /* A missing value is not an observation; a group with none keeps its slot and draws nothing. */
  const data = groups.map(g => g.data.filter(U.isNum));
  if (!data.some(d => d.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const est = data.map(d => kde(d));
  const peak = Math.max(...est.map(e => e.max), 1e-9);
  // The estimate's padded domain, not the raw data extent — the curve is drawn over the former.
  const xsAll = est.flatMap(e => e.xs);
  const [lo, hi] = [Math.min(...xsAll), Math.max(...xsAll)];
  const yTicks = U.ticks(lo, hi, 4);
  const padL = gutterFor(yTicks, face), padR = 10, padT = 10, padB = 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const slot = iw / Math.max(1, groups.length);
  const sy = U.scale(lo, hi, padT + ih, padT);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Violin plot'}. ` + groups.map((g, i) => {
        const s = [...(data[i] ?? [])].sort((a, b) => a - b);
        const name = g.label || 'group ' + (i + 1);
        if (!s.length) return `${name}: no values`;
        return `${name}: ${s.length} values, median ${+U.quantile(s, 0.5).toFixed(2)}, range ${s[0]} to ${s[s.length - 1]}`;
      }).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {est.map((e, i) => {
            if (!e.xs.length) return null; // an empty group: its slot stays, with no shape and no median
            const cx = padL + slot * i + slot / 2;
            const halfW = Math.min(slot * 0.42, 44);
            const dens = densityPoints(e);
            const right = dens.map(({x, y}) => [cx + (y / peak) * halfW, sy(x)]);
            const left = dens.map(({x, y}) => [cx - (y / peak) * halfW, sy(x)]).reverse();
            const d = U.linePath([...right, ...left]) + ' Z';
            const c = U.seriesColor(colors, i);
            const sorted = [...(data[i] ?? [])].sort((a, b) => a - b);
            const med = U.quantile(sorted, 0.5);
            return (
              <G key={i}>
                <Path d={d} fill={c} fillOpacity={0.3} stroke={c} strokeWidth={1.5} />
                {showMedian ? <SvgLine x1={cx - halfW * 0.5} y1={sy(med)} x2={cx + halfW * 0.5} y2={sy(med)} stroke={c} strokeWidth={2.5} /> : null}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      <SlotLabels labels={labels} padL={padL} padR={padR} />
    </View>
  );
}

export interface RidgelineChartProps {
  groups?: DistGroup[];
  height?: number;
  overlap?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Ridgeline — one density per row, rows deliberately overlapping.
 *
 * The overlap is the point: it buys vertical space so a dozen distributions fit where a dozen violins
 * would not, at the cost of occluding the tails. Rows are drawn LAST to FIRST so each sits in front of
 * the one behind it, which is what makes the overlap readable rather than muddy.
 */
export function RidgelineChart({groups = [], height = 220, overlap = 0.55, title, emptyText = 'No data to show', accessibilityLabel, style}: RidgelineChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 76, padR = 10;
  const iw = Math.max(0, w - padL - padR);
  const rows = groups.length || 1;
  /* The ridges rise `overlap` of a row above their own row, so the first one needs that much headroom: with the
     rows filling the full height its peak went above the top edge and was cut. */
  const rowH = height / (rows + overlap);
  const headroom = rowH * overlap;
  let dataLo = Infinity, dataHi = -Infinity;
  for (const g of groups) for (const v of g.data) { if (v < dataLo) dataLo = v; if (v > dataHi) dataHi = v; }
  const amp = rowH * (1 + overlap);
  const est = groups.map(g => kde(g.data));
  const peak = Math.max(...est.map(e => e.max), 1e-9);
  const xsAll = est.flatMap(e => e.xs);
  const [lo, hi] = xsAll.length ? [Math.min(...xsAll), Math.max(...xsAll)] : [0, 1];
  const sx = U.scale(lo, hi, padL, padL + iw);

  if (!groups.some(g => g.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Ridgeline plot'}. ${rows} distributions` +
        (groups.length ? `: ${groups.map((g, i) => g.label || 'group ' + (i + 1)).join(', ')}` : '') +
        (dataLo <= dataHi ? `, values from ${dataLo} to ${dataHi}` : '') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {est.map((e, i) => ({e, i})).reverse().map(({e, i}) => {
            const base = headroom + (i + 1) * rowH;
            const pts = densityPoints(e).map(({x, y}) => [sx(x), base - (y / peak) * amp]);
            const c = U.seriesColor(colors, i);
            return (
              <G key={i}>
                <Path d={U.areaPath(U.smoothPath(pts), pts, base)} fill={c} fillOpacity={0.55} />
                <Path d={U.smoothPath(pts)} fill="none" stroke={c} strokeWidth={1.5} />
              </G>
            );
          })}
        </Svg>
      ) : null}
      <View style={{position: 'absolute', left: 0, top: headroom, width: padL - 8}} pointerEvents="none">
        {groups.map((g, i) => (
          <View key={i} style={{height: rowH, justifyContent: 'flex-end'}}>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant, textAlign: 'right'}]} numberOfLines={1}>{g.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export interface DensityChartProps {
  series?: DistGroup[];
  height?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Density plot — overlaid smooth curves, for comparing two or three distributions on one axis.
 * Fills are translucent so overlap is visible; past three series the overlap stops being readable and a
 * ridgeline is the better component.
 */
export function DensityChart({series = [], height = 180, fill = true, title, emptyText = 'No data to show', accessibilityLabel, style}: DensityChartProps) {
  const {colors} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 34, padR = 10, padT = 10, padB = 14;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const est = series.map(s => kde(s.data));
  const peak = Math.max(...est.map(e => e.max), 1e-9);
  const xsAll = est.flatMap(e => e.xs);
  const [lo, hi] = xsAll.length ? [Math.min(...xsAll), Math.max(...xsAll)] : [0, 1];
  const sx = U.scale(lo, hi, padL, padL + iw);
  const sy = U.scale(0, peak, padT + ih, padT);

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Density plot'}. ` + series.map(s => `${s.label || 'series'}: ${s.data.length} values`).join(', ') + `. Range ${lo} to ${hi}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {est.map((e, i) => {
            const pts = e.xs.map((x, k) => [sx(x), sy(e.ys[k])]);
            const d = U.smoothPath(pts);
            const c = U.seriesColor(colors, i);
            return (
              <G key={i}>
                {fill ? <Path d={U.areaPath(d, pts, padT + ih)} fill={c} fillOpacity={0.22} /> : null}
                <Path d={d} fill="none" stroke={c} strokeWidth={2.5}
                  {...U.dashAttr(i)} />
              </G>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}

export interface BeeswarmChartProps {
  groups?: DistGroup[];
  height?: number;
  /** Axis labels under each group. Defaults to the groups' own `label`. */
  labels?: string[];
  radius?: number;
  title?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Beeswarm — every observation as a dot, nudged sideways only enough to stop overlapping.
 *
 * The one distribution chart that hides nothing: a violin smooths, a box plot summarises, this shows n.
 * Use it under a few hundred points; past that the swarm saturates and a violin reads better. Offsets
 * alternate left and right so the column stays centred instead of drifting to one side.
 */
export function BeeswarmChart({groups = [], height = 200, labels: labelsProp, radius = 3.5, title, emptyText = 'No data to show', accessibilityLabel, style}: BeeswarmChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const labels = labelsProp ?? groupLabels(groups);
  const [w, setW] = React.useState(0);
  const data = groups.map(g => g.data.filter(U.isNum));
  if (!data.some(d => d.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  /* Values are positions on a scale, not proportions: the domain fits them (zero forced in squeezed 1000..1010
     into a band), padded by a dot's radius so the extreme dots are not cut. */
  const [lo, hi] = U.paddedDomain(data.flat(), {pad: 0.06});
  const yTicks = U.ticks(lo, hi, 4);
  const padL = gutterFor(yTicks, face), padR = 10, padT = 10, padB = 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sy = U.scale(lo, hi, padT + ih, padT);
  const slot = iw / Math.max(1, groups.length);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Beeswarm plot'}. ` + groups.map((g, i) =>
        `${g.label || 'group ' + (i + 1)}: ${data[i]?.length ?? 0} points`).join(', ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {data.map((d, i) => {
            const cx = padL + slot * i + slot / 2;
            const placed: {y: number; x: number}[] = [];
            const c = U.seriesColor(colors, i);
            return (
              <G key={i}>
                {[...d].sort((a, b) => a - b).map((v, k) => {
                  const y = sy(v);
                  // step outward in alternating directions until nothing within 2r shares this row
                  let off = 0, dir = 1;
                  while (placed.some(p => Math.abs(p.y - y) < radius * 2 && Math.abs(p.x - off) < radius * 2)) {
                    dir = -dir;
                    if (dir === 1) off = Math.abs(off) + radius * 2;
                    off = dir * Math.abs(off);
                    if (Math.abs(off) > slot / 2) break;
                  }
                  placed.push({y, x: off});
                  return <Circle key={k} cx={cx + off} cy={y} r={radius} fill={c} fillOpacity={0.75} />;
                })}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      <SlotLabels labels={labels} padL={padL} padR={padR} />
    </View>
  );
}

export interface ErrorBarPoint { label?: string; value: number; low: number; high: number; }
export interface ErrorBarChartProps {
  points?: ErrorBarPoint[];
  height?: number;
  labels?: string[];
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  /** Text shown when there are no points. */
  emptyText?: string;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Error bars — a point estimate with its interval.
 *
 * Its own component rather than a flag on the line chart, because an interval changes what the chart
 * MEANS: a bare point invites the reader to treat a difference as real, and the interval is the only
 * thing that says whether it is. Anything reporting a measured average should use this instead of a bar.
 */
export function ErrorBarChart({points = [], height = 180, labels = [], accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: ErrorBarChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  // Four measurements of ONE quantity, so one role. Indexing the palette per point put `error` on the
  // fourth reading, which reads as "this measurement failed" rather than "this measurement is higher".
  const mark = colors[accent] || colors.primary;
  const [w, setW] = React.useState(0);
  if (!points.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  /* An interval axis fits the intervals: zero forced in squeezed 1000..1010 into a few pixels, where no two
     intervals could be told apart. */
  const [lo, hi] = U.paddedDomain(points.flatMap(p => [p.low, p.high, p.value]));
  const yTicks = U.ticks(lo, hi, 4);
  const padL = gutterFor(yTicks, face), padR = 10, padT = 10, padB = 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sy = U.scale(lo, hi, padT + ih, padT);
  const slot = iw / Math.max(1, points.length);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Point estimates with intervals'}. ` + points.map(p =>
        `${p.label || 'point'}: ${p.value}, interval ${p.low} to ${p.high}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {points.map((p, i) => {
            const cx = padL + slot * i + slot / 2;
            const c = mark;
            const cap = Math.min(10, slot * 0.2);
            return (
              <G key={i}>
                <SvgLine x1={cx} y1={sy(p.high)} x2={cx} y2={sy(p.low)} stroke={c} strokeWidth={2} />
                <SvgLine x1={cx - cap} y1={sy(p.high)} x2={cx + cap} y2={sy(p.high)} stroke={c} strokeWidth={2} />
                <SvgLine x1={cx - cap} y1={sy(p.low)} x2={cx + cap} y2={sy(p.low)} stroke={c} strokeWidth={2} />
                <Circle cx={cx} cy={sy(p.value)} r={4.5} fill={colors.surface} stroke={c} strokeWidth={2.5} />
              </G>
            );
          })}
        </Svg>
      ) : null}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
      <SlotLabels labels={labels} padL={padL} padR={padR} />
    </View>
  );
}
