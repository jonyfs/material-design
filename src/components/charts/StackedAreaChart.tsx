import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {YAxisLabels, XAxisLabels, ChartEmpty, LABEL_CHAR_W, useLabelFace} from './ChartAxis';
import {ChartLegend} from './DonutChart';

/**
 * Time shapes — stacked area, stream, step, range band, calendar heatmap.
 *
 * The plain line and area are here already. These five each answer a question those two answer badly:
 * how a total splits over time, how proportions shift when the total is noise, when a value holds rather
 * than glides, how wide the uncertainty is, and where activity clusters across weeks.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface TimeSeries { label?: string; data: number[]; }

export interface StackedAreaChartProps {
  /** Text shown when there is no data. */
  emptyText?: string;
  /** Name used for unlabelled series: "Series 1", "Series 2"... */
  seriesLabel?: string;
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  normalise?: boolean;
  curve?: 'linear' | 'smooth';
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Stacked area — a total over time, split by category.
 *
 * `normalise` switches to 100% stacking, and the distinction matters: absolute stacking answers "how big
 * is the total and who contributes", proportional stacking answers "how is the mix changing" and
 * deliberately throws the total away. Only the bottom band sits on a flat baseline, so only its shape is
 * read accurately — which is why the largest, steadiest series belongs at the bottom.
 */
export function StackedAreaChart({series = [], labels = [], height = 180, normalise = false, curve = 'smooth', title, unit = '', emptyText = 'No data to show', seriesLabel = 'Series', accessibilityLabel, style}: StackedAreaChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const padR = 8, padT = 10, padB = 4;
  const n = series[0]?.data.length || 0;

  const stacks: number[][] = [];
  for (let i = 0; i < n; i++) {
    const col = series.map(s => Math.max(0, s.data[i] || 0));
    const sum = col.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    stacks.push(col.map(v => (acc += normalise ? (v / sum) * 100 : v)));
  }
  const hi = normalise ? 100 : Math.max(1, ...stacks.map(c => c[c.length - 1] || 0));
  /* 38, or what the widest tick in the theme's `labelSmall` needs before the labels' 6dp gap (`need` has 12). */
  const need = T.tickLabelWidth(T.formatTicks(U.ticks(0, hi, 4), {unit: normalise ? '%' : unit}), LABEL_CHAR_W, face);
  const padL = Math.max(38, need - 6);
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sx = U.scale(0, Math.max(1, n - 1), padL, padL + iw);
  const sy = U.scale(0, hi, padT + ih, padT);
  const path = (pts: number[][]) => (curve === 'smooth' ? U.smoothPath(pts) : U.linePath(pts));

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || (!n ? (title ? `${title}. ${emptyText}` : emptyText) : `${title || 'Stacked area'}${normalise ? ', proportional' : ''}. ` +
        series.map(s => `${s.label || 'series'}: ${s.data[0]}${unit} to ${s.data[n - 1]}${unit}`).join('. ') + '.')}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {U.ticks(0, hi, 4).map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {series.map((s, si) => {
            const top = stacks.map((c, i) => [sx(i), sy(c[si])]);
            const bottom = stacks.map((c, i) => [sx(i), sy(si === 0 ? 0 : c[si - 1])]).reverse();
            if (!top.length) return null;
            const d = path(top) + ' L' + bottom.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + ' Z';
            return <Path key={si} d={d} fill={U.seriesColor(colors, si)} fillOpacity={0.82} />;
          })}
        </Svg>
      ) : null}
      {w > 0 && n ? <YAxisLabels ticks={U.ticks(0, hi, 4)} toY={sy} gutter={padL} unit={normalise ? '%' : unit} /> : null}
      {labels.length && w > 0 ? (
        /* Label i sits under sample i (the data's own x scale), also when fewer labels than samples are given; labels
           past the last sample have no point to sit under and are dropped (they piled up at the right edge). */
        <XAxisLabels labels={labels.slice(0, n)} plotWidth={iw} pitch={iw / Math.max(1, n - 1)} xAt={sx} containerWidth={w} />
      ) : null}
      {w > 0 && !n ? <View style={{position: 'absolute', left: 0, right: 0, top: 0, height}}><ChartEmpty height={height} message={emptyText} nested /></View> : null}
      {series.length > 1 ? <ChartLegend style={{marginTop: 12}} distinguishBy="color" series={series.map((s, i) => ({label: s.label || `${seriesLabel} ${i + 1}`}))} /> : null}
    </View>
  );
}

export interface StreamGraphProps {
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Stream graph — stacked areas centred on a wandering baseline instead of a flat one.
 *
 * Centring shares the distortion out instead of privileging the bottom band, which makes the SHAPE of
 * each stream readable at the cost of any of them being measurable against an axis. That trade is right
 * for "which of these grew" over many categories and wrong whenever a number has to be read off, so this
 * intentionally has no y axis at all — an axis on a stream graph implies a precision it cannot deliver.
 */
export function StreamGraph({series = [], labels = [], height = 180, title, emptyText = 'No data to show', accessibilityLabel, style}: StreamGraphProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 8, padR = 8, padT = 8, padB = 4;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const n = series[0]?.data.length || 0;

  const cols: {lo: number; hi: number}[][] = [];
  let peak = 1;
  for (let i = 0; i < n; i++) {
    const col = series.map(s => Math.max(0, s.data[i] || 0));
    const sum = col.reduce((a, b) => a + b, 0);
    peak = Math.max(peak, sum);
    let acc = -sum / 2;
    cols.push(col.map(v => { const lo = acc; acc += v; return {lo, hi: acc}; }));
  }
  const sx = U.scale(0, Math.max(1, n - 1), padL, padL + iw);
  const sy = U.scale(-peak / 2, peak / 2, padT + ih, padT);

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Stream graph'}. ` +
        series.map(s => `${s.label || 'series'}: ${s.data[0]} to ${s.data[n - 1]}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {series.map((s, si) => {
            // Every column holds one band per series, so `c[si]` is always there.
            const top = cols.flatMap((c, i) => { const b = c[si]; return b ? [[sx(i), sy(b.hi)]] : []; });
            const bottom = cols.flatMap((c, i) => { const b = c[si]; return b ? [[sx(i), sy(b.lo)]] : []; }).reverse();
            if (!top.length) return null;
            const d = U.smoothPath(top) + ' L' + bottom.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + ' Z';
            return <Path key={si} d={d} fill={U.seriesColor(colors, si)} fillOpacity={0.85} />;
          })}
        </Svg>
      ) : null}
      {labels.length && w > 0 ? (
        /* Label i sits under sample i (the data's own x scale), also when fewer labels than samples are given; labels
           past the last sample have no point to sit under and are dropped (they piled up at the right edge). */
        <XAxisLabels labels={labels.slice(0, n)} plotWidth={iw} pitch={iw / Math.max(1, n - 1)} xAt={sx} containerWidth={w} />
      ) : null}
    </View>
  );
}

export interface StepLineChartProps {
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  align?: 'before' | 'after' | 'middle';
  points?: boolean;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Step line — the value HOLDS, then jumps.
 *
 * For anything that changes discretely: a price, a headcount, a feature flag. A smooth line through the
 * same points implies the value passed through every intermediate figure, which for discrete data is
 * simply untrue, and interpolating a price between two observations invents prices that never existed.
 * `align` says when the step happens relative to the sample — 'after' is right for "this was the value
 * from here until the next reading", which is the common case.
 */
export function StepLineChart({series = [], labels = [], height = 180, align = 'after', points = false, title, unit = '', emptyText = 'No data to show', accessibilityLabel, style}: StepLineChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const [lo, hi] = U.extent(series.length ? series : [{data: [0, 1]}], {baseline: false});
  /* The baseline is not zero, so the gridlines carry their values; the gutter grows for long ones. */
  const yTicks = U.ticks(lo, hi, 4);
  const padL = Math.max(38, T.tickLabelWidth(T.formatTicks(yTicks, {unit}), LABEL_CHAR_W, face)), padR = 8, padT = 10, padB = 4;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  /* The longest series sets the x scale: sized from series[0] alone, a longer series ran off the right edge. */
  const n = Math.max(0, ...series.map(s => s.data.length)) || 2;
  const sx = U.scale(0, Math.max(1, n - 1), padL, padL + iw);
  const sy = U.scale(lo, hi, padT + ih, padT);

  /* A missing sample (null, NaN) is a gap, as in LineChart: it was read as 0 and dropped the step below an
     axis that excludes 0. The run after a gap starts at its own sample, not at a step from the missing one. */
  const stepPath = (d: number[]) => {
    const seg: (number[] | null)[] = [];
    d.forEach((v, i) => {
      if (!U.isNum(v)) { seg.push(null); return; }
      const x = sx(i), y = sy(v);
      if (i === 0 || !U.isNum(d[i - 1])) { seg.push([x, y]); return; }
      const px = sx(i - 1), py = sy(d[i - 1] as number);
      if (align === 'before') { seg.push([px, y], [x, y]); }
      else if (align === 'middle') { const mx = (px + x) / 2; seg.push([mx, py], [mx, y], [x, y]); }
      else { seg.push([x, py], [x, y]); }
    });
    return U.linePath(seg);
  };

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || U.summarise(series, {title: title || 'Step chart', unit})}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {series.map((s, si) => (
            <G key={si}>
              <Path d={stepPath(s.data)} fill="none" stroke={U.seriesColor(colors, si)} strokeWidth={2.5}
                strokeLinejoin="miter" {...U.dashAttr(si)} />
              {/* `points` marks the samples themselves, so a reader can tell a reading from the held stretch after it. */}
              {points ? s.data.map((v, i) => U.isNum(v) ? (
                <Circle key={i} cx={sx(i)} cy={sy(v)} r={3} fill={U.seriesColor(colors, si)} />
              ) : null) : null}
            </G>
          ))}
        </Svg>
      ) : null}
      {w > 0 && series.length ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} unit={unit} /> : null}
      {labels.length && w > 0 ? (
        /* Label i sits under sample i (the data's own x scale), also when fewer labels than samples are given; labels
           past the last sample have no point to sit under and are dropped (they piled up at the right edge). */
        <XAxisLabels labels={labels.slice(0, n)} plotWidth={iw} pitch={iw / Math.max(1, n - 1)} xAt={sx} containerWidth={w} />
      ) : null}
    </View>
  );
}

export interface RangeBand { label?: string; low: number[]; high: number[]; mid?: number[]; }
export interface RangeAreaChartProps {
  band?: RangeBand;
  labels?: string[];
  height?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Range band — a high/low envelope with an optional central line.
 *
 * For a forecast, a confidence interval, or a daily min–max. The band is the honest part: a forecast drawn
 * as a single line invites the reader to treat it as known, and the envelope is what communicates that it
 * is not. The mid line is drawn thinner than a normal series line on purpose, so the band reads as the
 * primary object rather than as decoration around a line.
 */
export function RangeAreaChart({band, labels = [], height = 180, title, unit = '', emptyText = 'No data to show', accessibilityLabel, style}: RangeAreaChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const low = band?.low || [], high = band?.high || [];
  /* No floor of 2: one sample has one label. The scale and the label pitch already guard n - 1 against zero. */
  const n = Math.max(low.length, high.length);
  /* Position, not a proportion: the domain fits the band (and its mid line). Zero forced in drew a band around
     1000 as a sliver at the top of the plot. */
  const [lo, hi] = U.paddedDomain([...low, ...high, ...(band?.mid || [])]);
  /* With a baseline that is not zero, unlabelled gridlines gave no scale at all: they carry their values. */
  const yTicks = U.ticks(lo, hi, 4);
  const padL = Math.max(38, T.tickLabelWidth(T.formatTicks(yTicks, {unit}), LABEL_CHAR_W, face)), padR = 8, padT = 10, padB = 4;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sx = U.scale(0, Math.max(1, n - 1), padL, padL + iw);
  const sy = U.scale(lo, hi, padT + ih, padT);
  const c = U.seriesColor(colors, 0);

  if (!band?.low.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Range band'}. ` +
        `Low ${Math.min(...low)}${unit} to ${Math.max(...low)}${unit}, high ${Math.min(...high)}${unit} to ${Math.max(...high)}${unit}.`}>
      {w > 0 && low.length ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          <Path fill={c} fillOpacity={0.24}
            d={U.smoothPath(high.map((v, i) => [sx(i), sy(v)]))
              + ' L' + [...low].map((v, i) => [sx(i), sy(v)]).reverse().map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + ' Z'} />
          <Path d={U.smoothPath(high.map((v, i) => [sx(i), sy(v)]))} fill="none" stroke={c} strokeWidth={1.5} strokeOpacity={0.7} />
          <Path d={U.smoothPath(low.map((v, i) => [sx(i), sy(v)]))} fill="none" stroke={c} strokeWidth={1.5} strokeOpacity={0.7} />
          {band?.mid ? <Path d={U.smoothPath(band.mid.map((v, i) => (U.isNum(v) ? [sx(i), sy(v)] : null)))} fill="none" stroke={c} strokeWidth={2} /> : null}
        </Svg>
      ) : null}
      {w > 0 && low.length ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} unit={unit} /> : null}
      {labels.length && w > 0 ? (
        /* Label i sits under sample i (the data's own x scale), also when fewer labels than samples are given; labels
           past the last sample have no point to sit under and are dropped (they piled up at the right edge). */
        <XAxisLabels labels={labels.slice(0, n)} plotWidth={iw} pitch={iw / Math.max(1, n - 1)} xAt={sx} containerWidth={w} />
      ) : null}
    </View>
  );
}

export interface CalendarHeatmapProps {
  values?: {date: string; value: number}[];
  weeks?: number;
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  startWeekday?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Calendar heatmap — the contribution-graph shape: one column per week, one cell per day.
 *
 * The matrix heatmap already here takes a 2-D array; this takes DATES and does the calendar arithmetic,
 * which is the whole difficulty. Intensity is bucketed into five steps rather than mapped continuously,
 * because on a 12px cell a continuous ramp is indistinguishable from noise — five levels are the most a
 * reader can actually tell apart at that size, which is why the pattern that popularised this uses five.
 */
export function CalendarHeatmap({values = [], weeks = 26, cell = 12, gap = 3, accent = 'primary', startWeekday = 0, title, emptyText = 'No data to show', accessibilityLabel, style}: CalendarHeatmapProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const byDate = new Map(values.map(v => [v.date, v.value]));
  const hi = Math.max(1, ...values.map(v => v.value));
  const c = colors[accent] || colors.primary;

  /* Self-measuring, like every other chart in this family. This one took fixed pixel geometry —
     `weeks × (cell + gap)` — so at 26 weeks it demanded 277px inside a 256px tile and spilled 21px past
     the edge, in any container narrower than its computed width. The cell size is now derived from the
     measured width, floored at 7px: below that the five intensity buckets stop being distinguishable and
     fewer weeks is the honest trade, so `weeks` is clamped instead of shrinking further. */
  const fitCell = w > 0 ? Math.max(7, Math.floor((w + gap) / weeks) - gap) : cell;
  const shown = w > 0 && fitCell === 7 ? Math.max(1, Math.floor((w + gap) / (7 + gap))) : weeks;
  const cw = Math.min(cell, fitCell);

  // Anchor on the latest date supplied so the grid ends where the data does, not on today.
  const latest = values[values.length - 1];
  const last = latest ? new Date(latest.date + 'T00:00:00') : new Date();
  const end = new Date(last);
  end.setDate(end.getDate() + ((7 + startWeekday - 1 - end.getDay()) % 7));   // finish the final week
  const days = shown * 7;
  const iso = (d: Date) => U.localIsoDate(d);

  const cols: {v: number | undefined; date: string}[][] = [];
  for (let wk = 0; wk < shown; wk++) {
    const col: {v: number | undefined; date: string}[] = [];
    for (let dow = 0; dow < 7; dow++) {
      const d = new Date(end);
      d.setDate(end.getDate() - (days - 1) + wk * 7 + dow);
      col.push({v: byDate.get(iso(d)), date: iso(d)});
    }
    cols.push(col);
  }
  const gridW = shown * (cw + gap) - gap, h = 7 * (cw + gap) - gap;
  // Five buckets: empty, then four quartiles of the observed maximum.
  const level = (v?: number) => (v === undefined || v <= 0 ? 0 : Math.min(4, Math.ceil((v / hi) * 4)));
  const opacity = [0, 0.28, 0.5, 0.74, 1];

  const active = values.filter(v => v.value > 0).length;
  if (!values.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{alignSelf: 'stretch'}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Calendar heatmap'}. ${shown} weeks, ${active} active days, busiest ${hi}.`}>
      {w > 0 ? (
        <Svg width={gridW} height={h}>
          {cols.map((col, wk) => col.map((d, dow) => {
            const lv = level(d.v);
            const fillOpacity = lv === 0 ? 1 : opacity[lv];
            return <Rect key={wk + '-' + dow} x={wk * (cw + gap)} y={dow * (cw + gap)} width={cw} height={cw} rx={Math.min(3, cw / 4)}
              fill={lv === 0 ? colors.surfaceContainerHighest : c} {...(fillOpacity === undefined ? {} : {fillOpacity})} />;
          }))}
        </Svg>
      ) : null}
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6}}>
        <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>less</Text>
        {[0, 1, 2, 3, 4].map(lv => (
          <View key={lv} style={{width: 10, height: 10, borderRadius: 3,
            backgroundColor: lv === 0 ? colors.surfaceContainerHighest : c, opacity: lv === 0 ? 1 : opacity[lv]}} />
        ))}
        <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>more</Text>
      </View>
    </View>
  );
}
