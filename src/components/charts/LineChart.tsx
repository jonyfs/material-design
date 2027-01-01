import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {Svg, Path, Circle, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {YAxisLabels, XAxisLabels, ChartEmpty, useLabelFace} from './ChartAxis';
import {ChartLegend} from './DonutChart';

/**
 * Line and area chart — the general time-series shape.
 *
 * Three things are deliberate and worth knowing before you change them.
 *
 * SERIES ARE DISTINGUISHED TWICE. Colour comes from the theme roles, and each series also gets its own
 * dash pattern. Colour alone fails WCAG 1.4.1 and fails anyone printing the chart, and it is the single
 * most common accessibility defect in charting libraries. The dashes cost nothing and can be turned off
 * with `distinguishBy="color"` when a chart is genuinely single-series.
 *
 * THE Y AXIS STARTS AT ZERO for areas and is free for lines. A filled area reads as a quantity, so
 * truncating its baseline overstates change; a line reads as a trend, where zero-anchoring can flatten
 * the thing you are trying to show. `baseline` overrides either way.
 *
 * IT MEASURES ITSELF. The chart takes no fixed width — it reads its own box via onLayout and redraws.
 * A chart with a hardcoded width is wrong on every screen but one, and RN has no percentage-width SVG.
 */
/** `null` (or NaN) marks a missing value: the line breaks there instead of dropping to zero or vanishing. */
export interface ChartSeries { label?: string; data: (number | null)[]; }
export interface LineChartProps {
  /** Text shown when there is no data. */
  emptyText?: string;
  /** Name used for unlabelled series: "Series 1", "Series 2"... */
  seriesLabel?: string;
  series?: ChartSeries[];
  labels?: string[];
  height?: number;
  area?: boolean;
  curve?: 'linear' | 'smooth';
  points?: boolean;
  grid?: boolean;
  axis?: boolean;
  baseline?: 'zero' | 'auto';
  distinguishBy?: 'color' | 'color+dash';
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  axisRow: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 6},
});

export function LineChart({
  series = [], labels = [], height = 180, area = false, curve = 'linear', points = false,
  grid = true, axis = true, baseline, distinguishBy = 'color+dash', unit = '', title,
  emptyText = 'No data to show', seriesLabel = 'Series', accessibilityLabel, style,
}: LineChartProps) {
  const {colors} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const padR = 12, padT = 8, padB = 4;
  const zeroed = baseline ? baseline === 'zero' : area;
  const [lo, hi] = U.extent(series.length ? series : [{data: [0, 1]}], {baseline: zeroed});
  const gridTicks = U.ticks(lo, hi, 4);
  const padL = axis ? Math.max(28, T.tickLabelWidth(T.formatTicks(gridTicks, {unit}), 6.4, face)) : 4;
  const innerW = Math.max(0, w - padL - padR);
  const innerH = Math.max(0, height - padT - padB);
  /* The x scale spans the LONGEST series: built from series[0] alone, a longer series ran off the right edge. */
  const nPts = series.reduce((m, s) => Math.max(m, s.data.length), 0);
  const x = U.scale(0, Math.max(1, (nPts || 2) - 1), padL, padL + innerW);
  const y = U.scale(lo, hi, padT + innerH, padT);

  return (
    <View
      style={[styles.root, style]}
      onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || (!nPts ? (title ? `${title}. ${emptyText}` : emptyText) : U.summarise(series, {title, unit}))}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {grid ? (
            <G>
              {gridTicks.map((t, i) => (
                <SvgLine key={i} x1={padL} y1={y(t)} x2={padL + innerW} y2={y(t)}
                  stroke={colors.outlineVariant} strokeWidth={1} />
              ))}
            </G>
          ) : null}
          {series.map((s, si) => {
            /* A missing value is a null point: the path breaks there and no marker is drawn. */
            const pts = s.data.map((v, i) => (U.isNum(v) ? [x(i), y(v)] : null));
            if (!pts.some(Boolean)) return null;
            const d = curve === 'smooth' ? U.smoothPath(pts) : U.linePath(pts);
            const c = U.seriesColor(colors, si);
            const dash = distinguishBy === 'color+dash' ? U.seriesDash(si) : null;
            return (
              <G key={si}>
                {area ? <Path d={U.gapAreaPath(pts, y(Math.max(lo, 0)), curve === 'smooth')} fill={c} fillOpacity={0.16} /> : null}
                <Path d={d} fill="none" stroke={c} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
                  {...(dash ? {strokeDasharray: dash.join(',')} : {})} />
                {points ? pts.map((p, i) => (p ? (
                  <Circle key={i} cx={p[0]} cy={p[1]} r={3} fill={colors.surface} stroke={c} strokeWidth={2} />
                ) : null)) : null}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {axis && grid && w > 0 && nPts ? <YAxisLabels ticks={gridTicks} toY={y} gutter={padL} unit={unit} /> : null}
      {axis && labels.length && w > 0 ? (
        <XAxisLabels labels={labels} plotWidth={innerW}
          pitch={innerW / Math.max(1, labels.length - 1)} xAt={i => x(i)} containerWidth={w} />
      ) : null}
      {w > 0 && !nPts ? (
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, height}}><ChartEmpty height={height} message={emptyText} nested /></View>
      ) : null}
      {series.length > 1 ? (
        <ChartLegend style={{marginTop: 12}} distinguishBy={distinguishBy}
          series={series.map((s, i) => ({label: s.label || `${seriesLabel} ${i + 1}`}))} />
      ) : null}
    </View>
  );
}

/** Area chart — the same component with the fill on and a zero baseline, which is what makes it honest. */
export function AreaChart(p: LineChartProps) {
  return <LineChart {...p} area />;
}

/**
 * Sparkline — a trend with no axes, grid, or labels, sized to sit inside a table cell or a metric card.
 * Deliberately not the same component with everything switched off: a sparkline has no room for a
 * legend or ticks, so the props that would produce an unreadable one are simply not offered.
 */
export interface SparklineProps {
  /** `null` (or NaN) marks a missing value: the line breaks there. */
  data?: (number | null)[];
  height?: number;
  width?: number;
  area?: boolean;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export function Sparkline({data = [], height = 32, width = 96, area = true, accent = 'primary', accessibilityLabel, style}: SparklineProps) {
  const {colors} = useTheme();
  if (!data.some(U.isNum)) return null;
  const [lo, hi] = U.extent([{data}], {baseline: false});
  const x = U.scale(0, Math.max(1, data.length - 1), 2, width - 2);
  const y = U.scale(lo, hi, height - 3, 3);
  const pts = data.map((v, i) => (U.isNum(v) ? [x(i), y(v)] : null));
  const d = U.smoothPath(pts);
  const c = colors[accent] || colors.primary;
  /* The end dot marks the latest value there is, which is not the last slot when that slot is missing. */
  const last = [...pts].reverse().find(Boolean);
  if (!last) return null; // unreachable: data has a finite value here
  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || U.summarise([{label: 'trend', data}])}>
      <Svg width={width} height={height}>
        {area ? <Path d={U.gapAreaPath(pts, height - 1, true)} fill={c} fillOpacity={0.16} /> : null}
        <Path d={d} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" />
        <Circle cx={last[0]} cy={last[1]} r={2.5} fill={c} />
      </Svg>
    </View>
  );
}
