import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty} from './ChartAxis';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';

/**
 * Narrative and summary shapes — timeline, Lorenz curve, small multiples, KPI, radial line.
 *
 * These are the ones a dashboard reaches for around its charts: the sequence of events, the inequality
 * measure, the same chart repeated across categories, the single number, and the cyclical line.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface TimelineEvent { label?: string; at: number; kind?: 'milestone' | 'note'; }
/** An axis label at a value on the event axis. */
export interface TimelineTick { label: string; at: number; }
export interface TimelineChartProps {
  events?: TimelineEvent[];
  min?: number;
  max?: number;
  height?: number;
  /**
   * Axis labels along the bottom edge. A `{label, at}` tick sits at its value, under the events at that value.
   * A plain string is spread evenly from `min` to `max` (first at the start, last at the end), which lines up
   * with the events only when the ticks cover the axis in equal steps.
   */
  ticks?: (string | TimelineTick)[];
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Timeline — events on one axis.
 *
 * Different from `GanttChart`, which draws spans, and from `DayTape`, which draws the spans of one working day: this
 * draws INSTANTS, and they get confused because all live on a time axis. Labels alternate above and below the line, which is what keeps closely-spaced
 * events readable — the usual failure of this form is overlapping labels, not overlapping marks.
 */
export function TimelineChart({events = [], min, max, height = 120, ticks = [], title, emptyText = 'No data to show', accessibilityLabel, style}: TimelineChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  if (!events.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const padX = 14, midY = height / 2;
  const iw = Math.max(0, w - padX * 2);
  const lo = min ?? Math.min(...events.map(e => e.at), 0);
  const hi = max ?? Math.max(...events.map(e => e.at), 1);
  const sx = (v: number) => padX + ((v - lo) / ((hi - lo) || 1)) * iw;
  /* Every event is the same kind of thing, so all take ONE role; milestone and note differ by solid vs hollow.
     Indexing the series palette per event put the fourth event in `error`. */
  const c = colors.primary;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Timeline'}. ` + events.map(e =>
        `${e.label || 'event'} at ${e.at}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <SvgLine x1={padX} y1={midY} x2={padX + iw} y2={midY} stroke={colors.outlineVariant} strokeWidth={2} />
          {events.map((e, i) => (
            <G key={i}>
              <SvgLine x1={sx(e.at)} y1={midY} x2={sx(e.at)} y2={i % 2 ? midY + 16 : midY - 16}
                stroke={c} strokeWidth={1.5} />
              {e.kind === 'note'
                ? <Circle cx={sx(e.at)} cy={midY} r={4} fill={colors.surface} stroke={c} strokeWidth={2} />
                : <Circle cx={sx(e.at)} cy={midY} r={5} fill={c} />}
            </G>
          ))}
        </Svg>
      ) : null}
      {/* Labels stay inside the container and a label that would print over its neighbour is dropped
          (the mark and the accessible description keep it); nothing runs off the edge or collides. */}
      {(() => {
        const boxes = T.placeLabels(events.map(e => sx(e.at)), 84, w);
        return events.map((e, i) => boxes[i].show ? (
          <Text key={i} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {position: 'absolute', width: 84, textAlign: 'center',
              left: boxes[i].left, top: i % 2 ? midY + 18 : midY - 34, color: colors.onSurfaceVariant}]}>{e.label}</Text>
        ) : null);
      })()}
      {/* A `{label, at}` tick sits at its value; plain strings are spread evenly, first at the start and last at the end. */}
      {ticks.length && w > 0 ? (() => {
        const xs = ticks.map((t, i) => (typeof t === 'object' ? sx(t.at)
          : padX + (ticks.length > 1 ? (iw * i) / (ticks.length - 1) : iw / 2)));
        const boxes = T.placeLabels(xs, 48, w, 1);
        return ticks.map((t, i) => boxes[i].show ? (
          <Text key={'t' + i} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {position: 'absolute', width: 48, textAlign: 'center',
              left: boxes[i].left, bottom: 0, color: colors.onSurfaceVariant}]}>{typeof t === 'object' ? t.label : t}</Text>
        ) : null);
      })() : null}
    </View>
  );
}

export interface LorenzCurveChartProps {
  values?: number[];
  height?: number;
  showGini?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Lorenz curve — cumulative share of a total against cumulative share of the population, with the Gini.
 *
 * The chart for concentration: how much of the revenue comes from how few of the customers. The diagonal
 * is perfect equality and the gap to it IS the inequality, which is why the diagonal is drawn rather than
 * implied — without it the curve is just a rising line. The Gini coefficient is computed as twice that
 * gap's area, and printed, because the shape alone does not let a reader put a number on it.
 */
export function LorenzCurveChart({values = [], height = 190, showGini = true, title, emptyText = 'No data to show', accessibilityLabel, style}: LorenzCurveChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const pad = 14;
  const side = Math.max(0, Math.min(w - pad * 2, height - pad * 2));
  const sorted = [...values].sort((a, b) => a - b);
  const total = sorted.reduce((s, v) => s + Math.max(0, v), 0) || 1;
  const pts: Array<[number, number]> = [[pad, pad + side]];
  let acc = 0;
  sorted.forEach((v, i) => {
    acc += Math.max(0, v);
    pts.push([pad + (side * (i + 1)) / sorted.length, pad + side - side * (acc / total)]);
  });
  /* Gini = 2 × the area between the diagonal and the curve, by the trapezoid rule. Computed from the values,
     not the pixels: before layout `side` is 0, and dividing by it printed "Gini NaN". */
  let areaUnder = 0, prevShare = 0, run = 0;
  for (const v of sorted) {
    run += Math.max(0, v);
    const share = run / total;
    areaUnder += ((prevShare + share) / 2) / sorted.length;
    prevShare = share;
  }
  const gini = Math.max(0, Math.min(1, 1 - 2 * areaUnder));
  const c = U.seriesColor(colors, 0);

  if (!values.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Lorenz curve'}. ${sorted.length} values, Gini coefficient ${gini.toFixed(2)}; 0 is perfect equality and 1 is total concentration.`}>
      {side > 0 ? (
        <Svg width={w} height={height}>
          <Rect x={pad} y={pad} width={side} height={side} rx={6} fill={colors.surfaceContainerHighest} fillOpacity={0.4} />
          <SvgLine x1={pad} y1={pad + side} x2={pad + side} y2={pad} stroke={colors.outline} strokeWidth={1} strokeDasharray="4,4" />
          <Path d={U.linePath(pts) + ` L${pad + side} ${pad + side} Z`} fill={c} fillOpacity={0.18} />
          <Path d={U.linePath(pts)} fill="none" stroke={c} strokeWidth={2.5} strokeLinejoin="round" />
        </Svg>
      ) : null}
      {showGini ? (
        <Text pointerEvents="none" style={[typescale.labelMedium, {position: 'absolute', right: 10, top: 10,
          color: colors.onSurface}]}>Gini {gini.toFixed(2)}</Text>
      ) : null}
    </View>
  );
}

export interface SmallMultipleSeries { label?: string; data: number[]; }
export interface SmallMultiplesChartProps {
  panels?: SmallMultipleSeries[];
  columns?: number;
  panelHeight?: number;
  sharedScale?: boolean;
  area?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Small multiples — the same chart repeated once per category.
 *
 * Tufte's answer to the overloaded multi-series line chart, and `sharedScale` is the prop that decides
 * whether it works: with one scale across all panels the panels are comparable, which is the entire
 * reason to use the form; with per-panel scales each shape is maximised and any comparison between panels
 * is a lie. It defaults to true, and turning it off should be a deliberate act.
 */
export function SmallMultiplesChart({panels = [], columns = 3, panelHeight = 56, sharedScale = true, area = true, title, emptyText = 'No data to show', accessibilityLabel, style}: SmallMultiplesChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const gap = 10;
  const pw = w > 0 ? (w - gap * (columns - 1)) / columns : 0;
  const all = panels.flatMap(p => p.data);
  const gLo = Math.min(...all, 0), gHi = Math.max(...all, 1);

  if (!panels.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {flexDirection: 'row', flexWrap: 'wrap', gap}, style]}
      onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Small multiples'}${sharedScale ? ', shared scale' : ', independent scales'}. ` +
        panels.map(p => `${p.label || 'panel'}: ${p.data[0]} to ${p.data[p.data.length - 1]}`).join('. ') + '.'}>
      {panels.map((p, i) => {
        const lo = sharedScale ? gLo : Math.min(...p.data, 0);
        const hi = sharedScale ? gHi : Math.max(...p.data, 1);
        const sx = U.scale(0, Math.max(1, p.data.length - 1), 2, Math.max(3, pw - 2));
        const sy = U.scale(lo, hi, panelHeight - 4, 4);
        const pts = p.data.map((v, k) => [sx(k), sy(v)]);
        // One measure across every panel, so one role: colour per panel encoded nothing and put panel four in `error`.
        const c = colors.primary;
        return (
          <View key={i} style={{width: pw}}>
            <Text numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, marginBottom: 2}]}>{p.label}</Text>
            {pw > 0 && pts.length ? (
              <Svg width={pw} height={panelHeight}>
                {area ? <Path d={U.areaPath(U.smoothPath(pts), pts, panelHeight - 1)} fill={c} fillOpacity={0.2} /> : null}
                <Path d={U.smoothPath(pts)} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" />
              </Svg>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export interface BigNumberChartProps {
  value?: string | number;
  label?: string;
  delta?: number;
  deltaUnit?: string;
  /**
   * Words after the delta, for the direction. The default is English (`above` / `below`) and the chart
   * ships no translations, so pass your app's own words from its i18n layer, for example
   * `deltaWords={{up: t('chart.above'), down: t('chart.below')}}`. Both keys are required.
   */
  deltaWords?: {up: string; down: string};
  improveWhen?: 'up' | 'down';
  trend?: number[];
  unit?: string;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * KPI — one number, its change, and a trend line.
 *
 * The most-used "chart" in any dashboard and the one most often built ad hoc. Two decisions carry it: the
 * delta's direction is stated in WORDS as well as colour and arrow, so it survives colour blindness and
 * greyscale; and `improveWhen` is required for the chart to judge at all — for churn or cost a decrease is
 * good, and hard-coding up-is-green is how a dashboard ends up congratulating itself on rising costs.
 */
export function BigNumberChart({value, label, delta, deltaUnit = '%', deltaWords = {up: 'above', down: 'below'}, improveWhen, trend = [], unit = '', accessibilityLabel, style}: BigNumberChartProps) {
  const {colors, typescale} = useTheme();
  const dir = delta == null ? null : delta >= 0 ? 'up' : 'down';
  const good = improveWhen && dir ? (improveWhen === dir) : null;
  const deltaColour = good === null ? colors.onSurfaceVariant : good ? colors.tertiary : colors.error;
  const sx = U.scale(0, Math.max(1, trend.length - 1), 1, 87);
  /* The trend's own range, not one stretched to zero: a KPI near 1000 drew a flat line against the top. */
  const [lo, hi] = U.paddedDomain(trend, {pad: 0});
  const sy = U.scale(lo, hi, 27, 3);

  return (
    <View style={[{gap: 4}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${label || 'Metric'}: ${value}${unit}` +
        (delta != null ? `, ${dir === 'up' ? 'up' : 'down'} ${Math.abs(delta)}${deltaUnit}${good === null ? '' : good ? ', an improvement' : ', a decline'}` : '') + '.'}>
      <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{label}</Text>
      <View style={{flexDirection: 'row', alignItems: 'flex-end', gap: 10}}>
        <Text style={[typescale.headlineMedium, {color: colors.onSurface}]}>{value}{unit}</Text>
        {trend.length ? (
          <Svg width={88} height={30}>
            <Path d={U.smoothPath(trend.map((v, i) => (U.isNum(v) ? [sx(i), sy(v)] : null)))} fill="none"
              stroke={U.seriesColor(colors, 0)} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        ) : null}
      </View>
      {delta != null ? (
        <Text style={[typescale.labelMedium, {color: deltaColour}]}>
          {dir === 'up' ? '↑' : '↓'} {Math.abs(delta)}{deltaUnit} {dir === 'up' ? deltaWords.up : deltaWords.down}
        </Text>
      ) : null}
    </View>
  );
}

export interface RadialLineChartProps {
  series?: {label?: string; data: number[]}[];
  axes?: string[];
  size?: number;
  max?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Radial line — a line chart in polar coordinates, closed into a loop.
 *
 * For cyclical series where the END should meet the START: hours of a day, months of a year. A flat line
 * chart puts December and January at opposite edges and hides any continuity across the boundary; this
 * joins them. Unlike a radar it is not for comparing unrelated axes — the axis order here is a real
 * sequence, so reordering it would be meaningless, where on a radar it is merely arbitrary.
 */
export function RadialLineChart({series = [], axes = [], size = 190, max, title, emptyText = 'No data to show', accessibilityLabel, style}: RadialLineChartProps) {
  const {colors, typescale} = useTheme();
  const cx = size / 2, cy = size / 2;
  const longest = axes.reduce((m, a) => Math.max(m, String(a || '').length), 0);
  const band = Math.min(size * 0.22, Math.max(14, longest * 5.6 + 4));
  const r = Math.max(size * 0.24, size / 2 - band);
  const n = Math.max(1, axes.length || series[0]?.data.length || 1);
  const hi = max ?? Math.max(1, ...series.flatMap(s => s.data));
  const angle = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const pt = (i: number, v: number): [number, number] => [cx + (v / hi) * r * Math.cos(angle(i)), cy + (v / hi) * r * Math.sin(angle(i))];

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Radial line chart'}. ` + series.map(s =>
        `${s.label || 'series'}: ` + Array.from({length: n}, (_, i) => { const v = s.data[i];
          return `${axes[i] || i + 1} ${U.isNum(v) ? v : 'no value'}`; }).join(', ')).join('. ') + '.'}>
      <Svg width={size} height={size}>
        {[0.34, 0.67, 1].map((k, i) => (
          <Circle key={i} cx={cx} cy={cy} r={r * k} fill="none" stroke={colors.outlineVariant} strokeWidth={1} />
        ))}
        {series.map((s, si) => {
          /* One slot per axis; a missing or absent value is a gap. A complete series is closed into a loop (the
             reason to use this form); one with gaps is drawn open, started just after a gap so the run that
             wraps from the last axis to the first stays joined. NaN used to reach the path, and a short series
             was closed early, back to its first point. */
          const slots = Array.from({length: n}, (_, i) => { const v = s.data[i]; return U.isNum(v) ? pt(i, v as number) : null; });
          if (!slots.some(Boolean)) return null;
          const gap = slots.indexOf(null);
          const d = gap < 0 ? U.linePath(slots) + ' Z' : U.linePath([...slots.slice(gap + 1), ...slots.slice(0, gap)]);
          const c = U.seriesColor(colors, si);
          return <Path key={si} d={d} fill="none" stroke={c} strokeWidth={2.5} strokeLinejoin="round"
            {...U.dashAttr(si)} />;
        })}
      </Svg>
      {axes.map((label, i) => {
        const p = pt(i, hi);
        const cos = Math.cos(angle(i));
        const lw = Math.max(24, band + 6);
        return (
          <Text key={i} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {position: 'absolute', width: lw,
              left: p[0] + (cos > 0.3 ? 3 : cos < -0.3 ? -lw - 3 : -lw / 2), top: p[1] - 8,
              textAlign: cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center',
              color: colors.onSurfaceVariant}]}>{label}</Text>
        );
      })}
    </View>
  );
}
