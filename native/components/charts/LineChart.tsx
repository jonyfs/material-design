import React from 'react';
import {View, Text, StyleSheet} from '../../rn.jsx';
import {Svg, Path, Circle, G, Line as SvgLine} from '../../svg.jsx';
import {useTheme} from '../../theme/ThemeProvider.jsx';
import U from './chartUtils.js';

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
export interface ChartSeries { label?: string; data: number[]; }
export interface LineChartProps {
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
  accessibilityLabel, style,
}: LineChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = axis ? 38 : 4, padR = 4, padT = 8, padB = 4;
  const innerW = Math.max(0, w - padL - padR);
  const innerH = Math.max(0, height - padT - padB);

  const zeroed = baseline ? baseline === 'zero' : area;
  const [lo, hi] = U.extent(series.length ? series : [{data: [0, 1]}], {baseline: zeroed});
  const x = U.scale(0, Math.max(1, (series[0]?.data.length || 2) - 1), padL, padL + innerW);
  const y = U.scale(lo, hi, padT + innerH, padT);
  const gridTicks = U.ticks(lo, hi, 4);

  return (
    <View
      style={[styles.root, style]}
      onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || U.summarise(series, {title, unit})}>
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
            const pts = s.data.map((v, i) => [x(i), y(v)]);
            if (!pts.length) return null;
            const d = curve === 'smooth' ? U.smoothPath(pts) : U.linePath(pts);
            const c = U.seriesColor(colors, si);
            const dash = distinguishBy === 'color+dash' ? U.seriesDash(si) : null;
            return (
              <G key={si}>
                {area ? <Path d={U.areaPath(d, pts, y(Math.max(lo, 0)))} fill={c} fillOpacity={0.16} /> : null}
                <Path d={d} fill="none" stroke={c} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
                  strokeDasharray={dash ? dash.join(',') : undefined} />
                {points ? pts.map((p, i) => (
                  <Circle key={i} cx={p[0]} cy={p[1]} r={3} fill={colors.surface} stroke={c} strokeWidth={2} />
                )) : null}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {axis && labels.length ? (
        <View style={styles.axisRow} pointerEvents="none">
          {labels.map((l, i) => (
            <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{l}</Text>
          ))}
        </View>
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
  data?: number[];
  height?: number;
  width?: number;
  area?: boolean;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export function Sparkline({data = [], height = 32, width = 96, area = true, accent = 'primary', accessibilityLabel, style}: SparklineProps) {
  const {colors} = useTheme();
  if (!data.length) return null;
  const [lo, hi] = U.extent([{data}], {baseline: false});
  const x = U.scale(0, Math.max(1, data.length - 1), 2, width - 2);
  const y = U.scale(lo, hi, height - 3, 3);
  const pts = data.map((v, i) => [x(i), y(v)]);
  const d = U.smoothPath(pts);
  const c = colors[accent] || colors.primary;
  const last = pts[pts.length - 1];
  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || U.summarise([{label: 'trend', data}])}>
      <Svg width={width} height={height}>
        {area ? <Path d={U.areaPath(d, pts, height - 1)} fill={c} fillOpacity={0.16} /> : null}
        <Path d={d} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" />
        <Circle cx={last[0]} cy={last[1]} r={2.5} fill={c} />
      </Svg>
    </View>
  );
}
