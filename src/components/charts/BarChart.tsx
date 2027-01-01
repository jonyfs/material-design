import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {Svg, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {YAxisLabels, XAxisLabels, ChartEmpty, useLabelFace} from './ChartAxis';
import {ChartLegend} from './DonutChart';

/**
 * Bar chart — vertical or horizontal, grouped or stacked.
 *
 * Bars always start at zero and that is not configurable, unlike the line chart's baseline. A bar's
 * LENGTH is the quantity, so a truncated axis makes a 2% difference look like a doubling; that is the
 * best-known way to lie with a chart and a component library should not offer it as an option.
 *
 * Rounded caps use `extraSmall` (4dp) rather than a full radius: at typical bar widths a full radius
 * eats a visible fraction of the bar and shortens what the reader is comparing.
 */
export interface BarSeries { label?: string; data: number[]; }
export interface BarChartProps {
  /** Text shown when there is no data. */
  emptyText?: string;
  /** Name used for unlabelled series: "Series 1", "Series 2"... */
  seriesLabel?: string;
  series?: BarSeries[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  stacked?: boolean;
  grid?: boolean;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  axisRow: {flexDirection: 'row', marginTop: 6},
});

export function BarChart({
  series = [], labels = [], height = 180, orientation = 'vertical', stacked = false,
  grid = true, unit = '', title, emptyText = 'No data to show', seriesLabel = 'Series', accessibilityLabel, style,
}: BarChartProps) {
  const {colors, shape, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const horiz = orientation === 'horizontal';
  /* Horizontal bars exist to accommodate long category names, so the gutter only pays for itself if the
     names are drawn in it. `padL` reserved 72px unconditionally while the label block was gated `!horiz`,
     which meant the one orientation that needs labels was structurally unable to render them — 28% of the
     plot area given to nothing. Labels now render there, and with none the gutter drops to 8px. */
  const n = series[0]?.data.length || 0;

  // Stacked compares totals, grouped compares the largest single bar — different extents.
  const totals = stacked
    ? [{data: Array.from({length: n}, (_, i) => series.reduce((s, x) => s + (x.data[i] || 0), 0))}]
    : series;
  const [lo, hi] = U.extent(totals.length ? totals : [{data: [0, 1]}], {baseline: true});
  const gridTicks = U.ticks(lo, hi, 4);
  const padT = 8, padR = 8, padB = 4;
  /* The category column grows with the label size, and as much as capitals widen the labels, up to a third of the
     chart so the bars keep the rest. */
  const uppercase = (typescale.labelSmall as {textTransform?: string}).textTransform === 'uppercase';
  const capitals = uppercase ? Math.max(1, ...labels.map(l => T.labelWidth(l, {textTransform: 'uppercase'}) / (T.labelWidth(l) || 1))) : 1;
  const categoryW = Math.max(72, Math.min(w / 3, 72 * (typescale.labelSmall.fontSize ?? 11) / 11 * capitals));
  const padL = horiz ? (labels.length ? categoryW : 8) : Math.max(28, T.tickLabelWidth(T.formatTicks(gridTicks, {unit}), 6.4, face));
  const innerW = Math.max(0, w - padL - padR);
  const innerH = Math.max(0, height - padT - padB);
  const r = shape.extraSmall ?? 4;

  const bars: React.ReactNode[] = [];
  if (n && w > 0) {
    const slot = (horiz ? innerH : innerW) / n;
    const groupPad = slot * 0.22;
    const bandW = slot - groupPad;
    const each = stacked ? bandW : bandW / Math.max(1, series.length);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      series.forEach((s, si) => {
        const v = s.data[i] || 0;
        const c = U.seriesColor(colors, si);
        if (horiz) {
          const x0 = U.scale(lo, hi, padL, padL + innerW)(stacked ? acc : lo);
          const x1 = U.scale(lo, hi, padL, padL + innerW)(stacked ? acc + v : v);
          const yTop = padT + i * slot + groupPad / 2 + (stacked ? 0 : si * each);
          bars.push(<Rect key={i + '-' + si} x={Math.min(x0, x1)} y={yTop} width={Math.max(1, Math.abs(x1 - x0))}
            height={Math.max(1, each - (stacked ? 0 : 2))} rx={r} fill={c} />);
        } else {
          const yb = U.scale(lo, hi, padT + innerH, padT);
          const y0 = yb(stacked ? acc : Math.max(lo, 0));
          const y1 = yb(stacked ? acc + v : v);
          const xLeft = padL + i * slot + groupPad / 2 + (stacked ? 0 : si * each);
          bars.push(<Rect key={i + '-' + si} x={xLeft} y={Math.min(y0, y1)} width={Math.max(1, each - (stacked ? 0 : 2))}
            height={Math.max(1, Math.abs(y1 - y0))} rx={r} fill={c} />);
        }
        acc += v;
      });
    }
  }

  return (
    <View
      style={[styles.root, style]}
      onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || (!n ? (title ? `${title}. ${emptyText}` : emptyText) : U.summarise(series, {title, unit}))}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {grid ? (
            <G>
              {gridTicks.map((t, i) => {
                const p = horiz ? U.scale(lo, hi, padL, padL + innerW)(t) : U.scale(lo, hi, padT + innerH, padT)(t);
                return horiz
                  ? <SvgLine key={i} x1={p} y1={padT} x2={p} y2={padT + innerH} stroke={colors.outlineVariant} strokeWidth={1} />
                  : <SvgLine key={i} x1={padL} y1={p} x2={padL + innerW} y2={p} stroke={colors.outlineVariant} strokeWidth={1} />;
              })}
            </G>
          ) : null}
          <G>{bars}</G>
        </Svg>
      ) : null}
      {horiz && labels.length ? (
        <View style={{position: 'absolute', left: 0, top: padT, width: padL - 8}} pointerEvents="none">
          {labels.map((l, i) => (
            <Text key={i} numberOfLines={1}
              style={[typescale.labelSmall, {color: colors.onSurfaceVariant, textAlign: 'right',
                height: innerH / Math.max(1, labels.length),
                lineHeight: innerH / Math.max(1, labels.length)}]}>{l}</Text>
          ))}
        </View>
      ) : null}
      {!horiz && grid && w > 0 ? (
        <YAxisLabels ticks={gridTicks} toY={U.scale(lo, hi, padT + innerH, padT)} gutter={padL} unit={unit} />
      ) : null}
      {!horiz && labels.length && w > 0 ? (
        <XAxisLabels labels={labels} plotWidth={innerW} pitch={innerW / Math.max(1, labels.length)}
          xAt={i => padL + (i + 0.5) * (innerW / Math.max(1, labels.length))} containerWidth={w} />
      ) : null}
      {w > 0 && !n ? (
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, height}}><ChartEmpty height={height} message={emptyText} nested /></View>
      ) : null}
      {series.length > 1 ? (
        <ChartLegend style={{marginTop: 12}} distinguishBy={'color'}
          series={series.map((s, i) => ({label: s.label || `${seriesLabel} ${i + 1}`}))} />
      ) : null}
    </View>
  );
}
