import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {YAxisLabels, XAxisLabels, ChartEmpty, useLabelFace} from './ChartAxis';
import {ChartLegend} from './DonutChart';

/**
 * Dual-encoding and range shapes — combo, Cleveland dot plot, floating bars, step area, 100% bar.
 *
 * Each one exists because a single encoding cannot carry its case: two units at once, many categories
 * with several measures, an interval with two meaningful ends, a held quantity, or a mix where the total
 * is deliberately discarded.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

/** Shortest a row may get when `height` is shared between rows: a labelSmall line plus a little air. */
const MIN_ROW = 20;

export interface ComboChartProps {
  /** Text shown when there is no data. */
  emptyText?: string;
  /** Legend names used when `bars.label` / `line.label` are missing. */
  barsLabel?: string;
  lineLabel?: string;
  labels?: string[];
  bars?: {label?: string; data: number[]};
  line?: {label?: string; data: number[]};
  height?: number;
  lineUnit?: string;
  barUnit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Combo — bars on the left axis, a line on the right.
 *
 * The only honest use of two axes: two different UNITS (revenue and conversion rate). Two axes for the
 * same unit is the classic manipulation, because the author chooses where the series cross. The two
 * scales are computed independently and each axis is drawn in its own series colour, so which line
 * belongs to which axis is never a guess.
 */
export function ComboChart({labels = [], bars, line, height = 180, lineUnit = '', barUnit = '', title, emptyText = 'No data to show', barsLabel = 'Bars', lineLabel = 'Line', accessibilityLabel, style}: ComboChartProps) {
  const {colors, shape, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const padT = 12, padB = 4;
  const bd = bars?.data || [], ld = line?.data || [];
  const n = Math.max(bd.length, ld.length, 1);
  /* A missing sample (null, NaN) is a gap: it takes no part in either scale. */
  const bn = bd.filter(U.isNum), ln = ld.filter(U.isNum);
  const bHi = Math.max(1, ...bn), lLo = Math.min(...ln, 0), lHi = Math.max(1, ...ln);
  const bTicks = U.ticks(0, bHi, 4);
  /* The right axis takes its labels from the same gridlines as the left one, so each right label sits on a line. */
  const right = U.alignedDomain(lLo, lHi, bTicks, bHi), lTicks = right.ticks;
  const padL = Math.max(28, T.tickLabelWidth(T.formatTicks(bTicks, {unit: barUnit}), 6.4, face));
  const padR = Math.max(28, T.tickLabelWidth(T.formatTicks(lTicks, {unit: lineUnit}), 6.4, face));
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const syB = U.scale(0, bHi, padT + ih, padT);
  const syL = U.scale(right.lo, right.hi, padT + ih, padT);
  const slot = iw / n;
  const cBar = U.seriesColor(colors, 0), cLine = U.seriesColor(colors, 1);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || (!bn.length && !ln.length ? (title ? `${title}. ${emptyText}` : emptyText) : T.comboAriaLabel({title, bars, line, barUnit, lineUnit}))}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {bTicks.map((t, i) => (
            <SvgLine key={i} x1={padL} y1={syB(t)} x2={padL + iw} y2={syB(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {bd.map((v, i) => (U.isNum(v) ? (
            <Rect key={i} x={padL + slot * i + slot * 0.18} y={syB(v)} width={slot * 0.64}
              height={Math.max(1, padT + ih - syB(v))} rx={shape.extraSmall ?? 4} fill={cBar} />
          ) : null))}
          <Path d={U.linePath(ld.map((v, i) => (U.isNum(v) ? [padL + slot * i + slot / 2, syL(v)] : null)))}
            fill="none" stroke={cLine} strokeWidth={2.5} strokeLinecap="round" />
          {ld.map((v, i) => (U.isNum(v) ? (
            <Circle key={i} cx={padL + slot * i + slot / 2} cy={syL(v)} r={3.5} fill={colors.surface} stroke={cLine} strokeWidth={2} />
          ) : null))}
        </Svg>
      ) : null}
      {w > 0 && bn.length ? <YAxisLabels ticks={bTicks} toY={syB} gutter={padL} unit={barUnit} /> : null}
      {w > 0 && ln.length ? <YAxisLabels ticks={lTicks} toY={syL} gutter={padR} unit={lineUnit} side="right" /> : null}
      {labels.length && w > 0 ? (
        <XAxisLabels labels={labels} plotWidth={iw} pitch={slot} xAt={i => padL + slot * i + slot / 2} containerWidth={w} />
      ) : null}
      {w > 0 && !bn.length && !ln.length ? (
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, height}}><ChartEmpty height={height} message={emptyText} nested /></View>
      ) : null}
      {bn.length || ln.length ? (
        <ChartLegend style={{marginTop: 12}} distinguishBy="color+dash"
          series={T.comboLegendSeries({bars, line}, barsLabel, lineLabel)} />
      ) : null}
    </View>
  );
}

export interface DotPlotRow { label?: string; values: number[]; }
export interface DotPlotChartProps {
  rows?: DotPlotRow[];
  seriesLabels?: string[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Cleveland dot plot — several measures per category, as dots on a shared row.
 *
 * Cleveland's own finding is the reason this exists: position along a common scale is judged more
 * accurately than length, angle, or area, so for comparing three measures across eight categories a dot
 * plot beats a grouped bar chart on the only axis that matters. It also uses a fraction of the ink, which
 * is what makes eight categories legible where twenty-four bars are not.
 */
export function DotPlotChart({rows = [], seriesLabels = [], unit = '', height, title, emptyText = 'No data to show', accessibilityLabel, style}: DotPlotChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const legendH = seriesLabels.length ? 20 : 0;
  const labelW = 96, rowH = height ? Math.max(MIN_ROW, (height - legendH) / Math.max(1, rows.length)) : 26;
  const all = rows.flatMap(r => r.values);
  const lo = Math.min(...all, 0), hi = Math.max(...all, 1);
  const iw = Math.max(0, w - labelW - 12);
  const sx = (v: number) => ((v - lo) / ((hi - lo) || 1)) * (iw - 12) + 6;

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Dot plot'}. ` + rows.map(r =>
        `${r.label || 'row'}: ` + r.values.map((v, i) => `${seriesLabels[i] || 'series ' + (i + 1)} ${v}${unit}`).join(', ')).join('. ') + '.'}>
      {rows.map((r, ri) => (
        <View key={ri} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={rowH - 8}>
              <SvgLine x1={sx(Math.min(...r.values))} y1={(rowH - 8) / 2} x2={sx(Math.max(...r.values))} y2={(rowH - 8) / 2}
                stroke={colors.outlineVariant} strokeWidth={2} />
              {r.values.map((v, si) => (
                <Circle key={si} cx={sx(v)} cy={(rowH - 8) / 2} r={5} fill={U.seriesColor(colors, si)} />
              ))}
            </Svg>
          ) : null}
        </View>
      ))}
      {seriesLabels.length ? (
        <View style={{flexDirection: 'row', gap: 14, marginTop: 4, height: legendH - 4, alignItems: 'center', marginLeft: labelW}}>
          {seriesLabels.map((l, i) => (
            <View key={i} style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
              <View style={{width: 9, height: 9, borderRadius: 5, backgroundColor: U.seriesColor(colors, i)}} />
              <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{l}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface RangeBarRow { label?: string; low: number; high: number; }
export interface RangeBarChartProps {
  rows?: RangeBarRow[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Floating bars — a bar that starts somewhere other than zero, because the interval is the value.
 *
 * The one case where a non-zero baseline is correct rather than a lie: a temperature range or a pay band
 * has two real ends, and anchoring it at zero would draw a quantity nobody asked about. That is exactly
 * why it is a separate component from `BarChart`, which forbids the same thing.
 */
export function RangeBarChart({rows = [], unit = '', height, title, emptyText = 'No data to show', accessibilityLabel, style}: RangeBarChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const labelW = 90, rowH = height ? Math.max(MIN_ROW, height / Math.max(1, rows.length)) : 26;
  const barH = Math.min(rowH - 8, 28);
  const lo = Math.min(...rows.map(r => r.low), 0), hi = Math.max(...rows.map(r => r.high), 1);
  const iw = Math.max(0, w - labelW - 8);
  const sx = (v: number) => ((v - lo) / ((hi - lo) || 1)) * iw;

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Range bars'}. ` + rows.map(r =>
        `${r.label || 'row'}: ${r.low}${unit} to ${r.high}${unit}`).join('. ') + '.'}>
      {rows.map((r, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={barH}>
              <Rect x={sx(r.low)} y={0} width={Math.max(2, sx(r.high) - sx(r.low))} height={barH}
                rx={shape.extraSmall ?? 4} fill={U.seriesColor(colors, i)} />
            </Svg>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export interface StepAreaChartProps {
  series?: {label?: string; data: number[]}[];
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
 * Step area — a held quantity, filled.
 *
 * The step line says when a value changed; filling it says how much was in effect for how long, so the
 * AREA is the integral. Right for headcount, inventory, or seats in use — anything where "how much, for
 * how long" is the question. Zero-anchored for the same reason `AreaChart` is: a filled shape reads as a
 * quantity.
 */
export function StepAreaChart({series = [], labels = [], height = 180, title, unit = '', emptyText = 'No data to show', accessibilityLabel, style}: StepAreaChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 36, padR = 8, padT = 10, padB = labels.length ? 20 : 6;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const all = series.flatMap(s => s.data);
  const hi = Math.max(1, ...all);
  const n = series[0]?.data.length || 2;
  const sx = U.scale(0, Math.max(1, n - 1), padL, padL + iw);
  const sy = U.scale(0, hi, padT + ih, padT);

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || U.summarise(series, {title: title || 'Step area', unit})}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {U.ticks(0, hi, 4).map((t, i) => (
            <SvgLine key={i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {series.map((s, si) => {
            const pts: number[][] = [];
            s.data.forEach((v, i) => {
              const x = sx(i), y = sy(v);
              if (i) pts.push([x, sy(s.data[i - 1])]);
              pts.push([x, y]);
            });
            if (!pts.length) return null;
            const c = U.seriesColor(colors, si);
            const d = U.linePath(pts);
            return (
              <G key={si}>
                <Path d={U.areaPath(d, pts, sy(0))} fill={c} fillOpacity={0.28} />
                <Path d={d} fill="none" stroke={c} strokeWidth={2.5} strokeLinejoin="miter" />
              </G>
            );
          })}
        </Svg>
      ) : null}
      {labels.length ? (
        <View style={{flexDirection: 'row', justifyContent: 'space-between'}} pointerEvents="none">
          {labels.map((l, i) => <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{l}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

export interface NormalizedBarChartProps {
  series?: {label?: string; data: number[]}[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * 100% stacked bar — composition per category, totals discarded.
 *
 * Separate from `BarChart({stacked})` because it answers a different question and has a different
 * failure mode: every bar reaches full length, so a category with three observations looks exactly as
 * substantial as one with three thousand. Use it only when the mix is the point and the reader has the
 * totals elsewhere; the accessible summary states the percentages, since that is all the chart encodes.
 */
export function NormalizedBarChart({series = [], labels = [], height = 180, orientation = 'vertical', title, emptyText = 'No data to show', accessibilityLabel, style}: NormalizedBarChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const horiz = orientation === 'horizontal';
  const padL = horiz ? 80 : 8, padR = 8, padT = 8, padB = !horiz && labels.length ? 20 : 6;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const n = series[0]?.data.length || 0;
  const slot = (horiz ? ih : iw) / Math.max(1, n);
  const band = slot * 0.7;

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const col = series.map(s => Math.max(0, s.data[i] || 0));
    const sum = col.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    col.forEach((v, si) => {
      const f0 = acc / sum, f1 = (acc + v) / sum;
      acc += v;
      cells.push(horiz
        ? <Rect key={i + '-' + si} x={padL + f0 * iw} y={padT + slot * i + (slot - band) / 2}
            width={Math.max(1, (f1 - f0) * iw)} height={band} fill={U.seriesColor(colors, si)} />
        : <Rect key={i + '-' + si} x={padL + slot * i + (slot - band) / 2} y={padT + (1 - f1) * ih}
            width={band} height={Math.max(1, (f1 - f0) * ih)} fill={U.seriesColor(colors, si)} />);
    });
  }

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Proportional bars'}. ` + (labels.length ? labels : Array.from({length: n}, (_, i) => 'category ' + (i + 1))).map((lab, i) => {
        const col = series.map(s => Math.max(0, s.data[i] || 0));
        const sum = col.reduce((a, b) => a + b, 0) || 1;
        return `${lab}: ` + col.map((v, si) => `${series[si]?.label || 'part'} ${Math.round((v / sum) * 100)} percent`).join(', ');
      }).join('. ') + '.'}>
      {w > 0 ? <Svg width={w} height={height}>{cells}</Svg> : null}
      {horiz && labels.length ? (
        <View style={{position: 'absolute', left: 0, top: padT, width: padL - 8}} pointerEvents="none">
          {labels.map((l, i) => (
            <Text key={i} numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurfaceVariant,
              textAlign: 'right', height: slot, lineHeight: slot}]}>{l}</Text>
          ))}
        </View>
      ) : null}
      {!horiz && labels.length ? (
        <View style={{flexDirection: 'row'}} pointerEvents="none">
          {labels.map((l, i) => <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, flex: 1, textAlign: 'center'}]}>{l}</Text>)}
        </View>
      ) : null}
    </View>
  );
}
