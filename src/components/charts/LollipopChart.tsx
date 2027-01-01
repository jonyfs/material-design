import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, YAxisLabels, XAxisLabels, LABEL_CHAR_W, useLabelFace} from './ChartAxis';
import T from './chartText';
import {textFace} from '../../theme/typeface.js';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

/**
 * Comparison shapes — lollipop, dumbbell, slope, Pareto, population pyramid.
 *
 * All five exist because a bar chart answers "how much" and these answer sharper questions: which is
 * biggest with less ink, how far two states are apart, who overtook whom, which few causes dominate, and
 * how two populations mirror each other. Reaching for a bar chart for any of them loses the point.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

/** Shortest a row may get when `height` is shared between rows: a labelSmall line plus a little air. */
const MIN_ROW = 20;

export interface RankRow { label?: string; value: number; }

export interface LollipopChartProps {
  rows?: RankRow[];
  /** Total height, shared between the rows. A row never gets less than 20dp (one label line), so a small height
   *  with many rows grows past it. Left out, each row takes its natural height. */
  height?: number;
  unit?: string;
  sort?: boolean;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Lollipop — a bar reduced to a line and a dot.
 *
 * Same encoding as a horizontal bar (position of the dot) with a fraction of the ink, which matters once
 * there are more than about eight categories and solid bars start to dominate the page. Sorted
 * descending by default, because a ranking is what this chart is for and an unsorted one makes the reader
 * do the sorting.
 */
export function LollipopChart({rows = [], height, unit = '', sort = true, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: LollipopChartProps) {
  const theme = useTheme();
  const {colors, typescale} = theme;
  /* ONE role for every row, not one per row. These rows are five values of the SAME measure, so
     colouring them differently encodes a distinction that does not exist — and with six roles in the
     series palette the fourth row landed on `error`, which in M3 means error. Per-category colour is
     right only where the categories ARE the series (treemap, waffle, funnel, marimekko). */
  const bar = colors[accent] || colors.primary;
  const [w, setW] = React.useState(0);
  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const data = sort ? [...rows].sort((a, b) => b.value - a.value) : rows;
  /* `height` sizes the chart by sharing it between the rows; without it each row keeps its natural 26dp.
     A row never drops below MIN_ROW, so a short height with many rows grows past it instead of overlapping. */
  const labelW = 104, rowH = height ? Math.max(MIN_ROW, height / data.length) : 26;
  const hi = Math.max(1, ...data.map(r => r.value));
  /* Measured in the `labelMedium` the values are drawn in, with the family the `src/rn` Text seam gives it. */
  const {fontSize = 12, letterSpacing = 0.5, fontWeight = '500', fontFamily = textFace(theme as {typeface?: Record<string, string>}).fontFamily, textTransform} = typescale.labelMedium as {fontSize?: number; letterSpacing?: number; fontWeight?: string; fontFamily?: string; textTransform?: string};
  const valueFace = {fontSize, letterSpacing, fontWeight: String(fontWeight), textTransform, ...(fontFamily ? {fontFamily} : {})};
  /* The value column fits the widest value on one line: a fixed 40dp wrapped "1234.5%" onto two. */
  const valueW = Math.max(40, Math.ceil(Math.max(...data.map(r => T.labelWidth(`${r.value}${unit}`, valueFace)))) + 2);
  const iw = Math.max(0, w - labelW - valueW - 4);
  const sx = (v: number) => (Math.max(0, v) / hi) * iw;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Ranking'}. ` + data.map((r, i) =>
        `${i + 1}. ${r.label || 'item'}: ${r.value}${unit}`).join('. ') + '.'}>
      {data.map((r, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={rowH - 8}>
              <SvgLine x1={0} y1={(rowH - 8) / 2} x2={Math.max(2, sx(r.value))} y2={(rowH - 8) / 2}
                stroke={bar} strokeWidth={2} />
              <Circle cx={Math.max(2, sx(r.value))} cy={(rowH - 8) / 2} r={5} fill={bar} />
            </Svg>
          ) : null}
          <Text numberOfLines={1} style={[typescale.labelMedium, {color: colors.onSurface, width: valueW, textAlign: 'right'}]}>{r.value}{unit}</Text>
        </View>
      ))}
    </View>
  );
}

export interface DumbbellRow { label?: string; from: number; to: number; }
export interface DumbbellChartProps {
  rows?: DumbbellRow[];
  /** Total height, legend included, shared between the rows. A row never gets less than 20dp (one label line), so
   *  a small height with many rows grows past it. Left out, each row takes its natural height. */
  height?: number;
  fromLabel?: string;
  toLabel?: string;
  unit?: string;
  improveWhen?: 'up' | 'down';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Dumbbell — two states per category, joined.
 *
 * The right answer to "before and after" and the reason grouped bars are usually wrong for it: grouped
 * bars encode both values from a shared baseline and leave the reader to subtract, while the connecting
 * line IS the change, drawn directly. The two ends are told apart by fill rather than only by colour —
 * hollow for the earlier state, solid for the later — so direction survives greyscale.
 */
export function DumbbellChart({rows = [], height, fromLabel, toLabel, unit = '', improveWhen, accent = 'tertiary', title, emptyText = 'No data to show', accessibilityLabel, style}: DumbbellChartProps) {
  const {colors, typescale} = useTheme();
  /* No polarity declared means no judgement: one role for every end dot, and direction is read from the
     hollow-to-solid pair, which this component already relies on for greyscale. Only when the caller says
     which way is better does colour become meaningful — for churn, down IS better, and the first version
     drew that drop in `error`. */
  const endColour = (r: {from: number; to: number}) => {
    if (!improveWhen) return colors[accent] || colors.tertiary;
    const better = improveWhen === 'up' ? r.to >= r.from : r.to <= r.from;
    return better ? colors.tertiary : colors.error;
  };
  const [w, setW] = React.useState(0);
  const legendH = fromLabel || toLabel ? 20 : 0;
  const labelW = 104, rowH = height ? Math.max(MIN_ROW, (height - legendH) / Math.max(1, rows.length)) : 28;
  const all = rows.flatMap(r => [r.from, r.to]);
  // No `, 0` here: the pair IS the message, and anchoring at zero squeezes a 71→84 change into a sliver.
  const lo = Math.min(...all), hi = Math.max(...all);
  const iw = Math.max(0, w - labelW - 8);
  const sx = (v: number) => ((v - lo) / ((hi - lo) || 1)) * (iw - 12) + 6;

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Change by category'}. ` + rows.map(r =>
        `${r.label || 'item'}: ${r.from}${unit} to ${r.to}${unit}, ${r.to >= r.from ? 'up' : 'down'} ${Math.abs(r.to - r.from)}${unit}`).join('. ') + '.'}>
      {rows.map((r, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={rowH - 8}>
              <SvgLine x1={sx(r.from)} y1={(rowH - 8) / 2} x2={sx(r.to)} y2={(rowH - 8) / 2}
                stroke={colors.outline} strokeWidth={2} />
              <Circle cx={sx(r.from)} cy={(rowH - 8) / 2} r={5} fill={colors.surface} stroke={colors.onSurfaceVariant} strokeWidth={2} />
              <Circle cx={sx(r.to)} cy={(rowH - 8) / 2} r={5.5} fill={endColour(r)} />
            </Svg>
          ) : null}
        </View>
      ))}
      {fromLabel || toLabel ? (
        <View style={{flexDirection: 'row', gap: 16, marginTop: 4, height: legendH - 4, alignItems: 'center', marginLeft: labelW}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            <Svg width={12} height={12}><Circle cx={6} cy={6} r={5} fill={colors.surface} stroke={colors.onSurfaceVariant} strokeWidth={2} /></Svg>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{fromLabel}</Text>
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            <Svg width={12} height={12}><Circle cx={6} cy={6} r={5.5} fill={colors[accent] || colors.tertiary} /></Svg>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{toLabel}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface SlopeSeries { label?: string; data: number[]; }
export interface SlopeChartProps {
  series?: SlopeSeries[];
  stops?: string[];
  height?: number;
  rank?: boolean;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Slope chart, and its ranked form the bump chart.
 *
 * A line chart with two or three x positions and every series labelled at both ends. Its whole job is
 * showing CROSSINGS — who overtook whom — which is why `rank` exists: with it the y axis is position
 * rather than value, so 1st stays 1st visually even when the underlying numbers move a lot. Value mode
 * answers "by how much", rank mode answers "in what order"; they are different questions and mixing them
 * up is the usual misuse.
 */
export function SlopeChart({series = [], stops = [], height = 220, rank = false, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: SlopeChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padL = 92, padR = 92, padT = 14, padB = 18;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const n = stops.length || series[0]?.data.length || 2;

  // In rank mode each column is re-ranked independently, so the axis is order and not magnitude.
  const ranked = React.useMemo(() => {
    if (!rank) return series.map(s => s.data);
    const out = series.map(s => [...s.data]);
    for (let c = 0; c < n; c++) {
      const col = series.map((s, i) => ({i, v: s.data[c] ?? 0})).sort((a, b) => b.v - a.v);
      col.forEach((e, pos) => { const row = out[e.i]; if (row) row[c] = pos + 1; }); // e.i indexes `series`, so the row exists
    }
    return out;
  }, [series, rank, n]);

  const all = ranked.flat();
  const lo = rank ? 1 : Math.min(...all, 0);
  const hi = rank ? Math.max(...all, 2) : Math.max(...all, 1);
  const sy = rank ? U.scale(lo, hi, padT, padT + ih) : U.scale(lo, hi, padT + ih, padT);
  const sx = (i: number) => padL + (iw * i) / Math.max(1, n - 1);
  /* End labels are moved apart (16dp, one line) so series that start or end close together do not print on top
     of each other, and a name keeps its series colour only where that colour reads at 4.5:1 on the surface. */
  const startY = T.dodgeLabels(ranked.map(d => sy(d[0] ?? NaN)), 16, 8, height - 8);
  const endY = T.dodgeLabels(ranked.map(d => sy(d[n - 1] ?? NaN)), 16, 8, height - 8);

  if (!series.some(s => s.data.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || (rank ? 'Bump chart' : 'Slope chart')}. ` + series.map((s, i) =>
        `${s.label || 'series'}: ${rank ? 'rank ' : ''}${ranked[i]?.[0]} to ${ranked[i]?.[n - 1]}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {Array.from({length: n}, (_, i) => (
            <SvgLine key={i} x1={sx(i)} y1={padT} x2={sx(i)} y2={padT + ih} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {ranked.map((d, si) => {
            const pts = d.slice(0, n).map((v, i) => [sx(i), sy(v)]);
            const c = U.seriesColor(colors, si);
            return (
              <G key={si}>
                <Path d={U.linePath(pts)} fill="none" stroke={c} strokeWidth={2.5} strokeLinecap="round"
                  {...U.dashAttr(si)} />
                {pts.map((p, i) => <Circle key={i} cx={p[0]} cy={p[1]} r={4} fill={colors.surface} stroke={c} strokeWidth={2.5} />)}
              </G>
            );
          })}
        </Svg>
      ) : null}
      {/* Labels at both ends — a slope chart with a legend forces the reader to look away and back. */}
      <View style={{position: 'absolute', left: 0, top: 0, width: padL - 8}} pointerEvents="none">
        {series.map((s, i) => (
          <Text key={i} style={[typescale.labelSmall, {color: T.readableOn(colors.surface, [U.seriesColor(colors, i), colors.onSurface]), position: 'absolute',
            top: (startY[i] ?? NaN) - 8, right: 0, textAlign: 'right'}]} numberOfLines={1}>{s.label}</Text>
        ))}
      </View>
      <View style={{position: 'absolute', right: 0, top: 0, width: padR - 8}} pointerEvents="none">
        {series.map((s, i) => (
          <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, position: 'absolute',
            top: (endY[i] ?? NaN) - 8, left: 0}]} numberOfLines={1}>
            {rank ? '#' + ranked[i]?.[n - 1] : s.data[n - 1] + unit}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Bump chart — the ranked slope chart. Positions, not values. */
export function BumpChart(p: SlopeChartProps) { return <SlopeChart {...p} rank />; }

export interface ParetoChartProps {
  rows?: RankRow[];
  height?: number;
  threshold?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Pareto — bars descending with the cumulative percentage over them.
 *
 * The chart for "which few causes account for most of the effect", and the cumulative line is not
 * optional: bars alone leave the reader adding up percentages by eye, which is the work the chart exists
 * to do. Bars are sorted descending because the cumulative curve is only monotonic if they are — an
 * unsorted Pareto is not a Pareto. The 80% marker is drawn by default since that is the convention the
 * chart is named for.
 */
export function ParetoChart({rows = [], height = 200, threshold = 80, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: ParetoChartProps) {
  const {colors, shape, typescale} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  const data = [...rows].sort((a, b) => b.value - a.value);
  const total = data.reduce((s, r) => s + Math.max(0, r.value), 0) || 1;
  const hi = Math.max(1, ...data.map(r => r.value));
  /* Both gutters carry their axis: counts on the left, the cumulative percentage on the right, each sized for
     the labels it prints. They were reserved and left blank. Categories print under the bars. */
  const barTicks: number[] = U.ticks(0, hi, 4), pctTicks = [0, 25, 50, 75, 100];
  /* The count axis ends on a tick at or above the tallest bar, so the top of the scale is labelled. */
  const top = barTicks[barTicks.length - 1] ?? hi;
  if (top < hi) barTicks.push(+(top + (barTicks[1] ?? hi) - (barTicks[0] ?? 0)).toFixed(10));
  const barMax = barTicks[barTicks.length - 1] ?? hi;
  const padL = Math.max(28, T.tickLabelWidth(T.formatTicks(barTicks, {unit}), LABEL_CHAR_W, face));
  const padR = Math.max(28, T.tickLabelWidth(T.formatTicks(pctTicks, {unit: '%'}), LABEL_CHAR_W, face));
  const padT = 12, padB = 4;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const slot = iw / Math.max(1, data.length);
  const syBar = U.scale(0, barMax, padT + ih, padT);
  const syPct = U.scale(0, 100, padT + ih, padT);
  let run = 0;
  const cum = data.map(r => { run += Math.max(0, r.value); return (run / total) * 100; });
  const pts = cum.map((p, i) => [padL + slot * i + slot / 2, syPct(p)]);
  const vital = cum.findIndex(p => p >= threshold) + 1;

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Pareto chart'}. ` +
        `${vital} of ${data.length} categories account for ${threshold} percent. ` +
        data.map((r, i) => `${r.label || 'item'}: ${r.value}${unit}, cumulative ${Math.round(cum[i] ?? NaN)} percent`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {barTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={syBar(t)} x2={padL + iw} y2={syBar(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          <SvgLine x1={padL} y1={syPct(threshold)} x2={padL + iw} y2={syPct(threshold)}
            stroke={colors.outline} strokeWidth={1} strokeDasharray="4,4" />
          {data.map((r, i) => (
            <Rect key={i} x={padL + slot * i + slot * 0.14} y={syBar(r.value)}
              width={slot * 0.72} height={Math.max(1, padT + ih - syBar(r.value))}
              rx={shape.extraSmall ?? 4} fill={U.seriesColor(colors, 0)} fillOpacity={i < vital ? 1 : 0.42} />
          ))}
          <Path d={U.linePath(pts)} fill="none" stroke={U.seriesColor(colors, 1)} strokeWidth={2.5} strokeLinecap="round" />
          {pts.map((p, i) => <Circle key={i} cx={p[0]} cy={p[1]} r={3.5} fill={colors.surface} stroke={U.seriesColor(colors, 1)} strokeWidth={2} />)}
        </Svg>
      ) : null}
      {/* No legend: the two series are different marks (bars and a line with dots), and each has its own
          labelled axis, counts on the left and percent on the right. */}
      {w > 0 && data.length ? <YAxisLabels ticks={barTicks} toY={syBar} gutter={padL} unit={unit} /> : null}
      {w > 0 && data.length ? <YAxisLabels ticks={pctTicks} toY={syPct} gutter={padR} unit="%" side="right" /> : null}
      {w > 0 && data.length ? (
        <Text numberOfLines={1} pointerEvents="none" style={[typescale.labelSmall, {position: 'absolute', right: padR + 4,
          top: syPct(threshold) - 17, color: colors.onSurfaceVariant}]}>{`${threshold}%`}</Text>
      ) : null}
      {w > 0 && data.length ? (
        <XAxisLabels labels={data.map(r => r.label || '')} plotWidth={iw} pitch={slot}
          xAt={i => padL + slot * i + slot / 2} containerWidth={w} />
      ) : null}
    </View>
  );
}

export interface PyramidRow { label?: string; left: number; right: number; }
export interface PopulationPyramidChartProps {
  rows?: PyramidRow[];
  leftLabel?: string;
  rightLabel?: string;
  height?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Population pyramid, and its ungrouped sibling the tornado chart.
 *
 * Two series mirrored around a shared centre. It only works when both sides share ONE scale — the whole
 * read is "is this side longer than that side at this row", and per-side scales silently destroy it, so
 * the extent is computed across both.
 */
export function PopulationPyramidChart({rows = [], leftLabel, rightLabel, height, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: PopulationPyramidChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const headH = leftLabel || rightLabel ? 20 : 0;
  const midW = 62, rowH = height ? Math.max(MIN_ROW, (height - headH) / Math.max(1, rows.length)) : 22;
  const barH = Math.min(rowH - 5, 28);
  const hi = Math.max(1, ...rows.flatMap(r => [r.left, r.right]));
  const side = Math.max(0, (w - midW) / 2);

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Population pyramid'}. ` + rows.map(r =>
        `${r.label || 'band'}: ${leftLabel || 'left'} ${r.left}${unit}, ${rightLabel || 'right'} ${r.right}${unit}`).join('. ') + '.'}>
      {leftLabel || rightLabel ? (
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: headH - 4, marginBottom: 4}}>
          <Text style={[typescale.labelSmall, {color: U.seriesColor(colors, 0)}]}>{leftLabel}</Text>
          <Text style={[typescale.labelSmall, {color: U.seriesColor(colors, 1)}]}>{rightLabel}</Text>
        </View>
      ) : null}
      {rows.map((r, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          {w > 0 ? (
            <Svg width={side} height={barH}>
              <Rect x={side - (r.left / hi) * side} y={0} width={Math.max(1, (r.left / hi) * side)} height={barH}
                rx={shape.extraSmall ?? 4} fill={U.seriesColor(colors, 0)} />
            </Svg>
          ) : null}
          <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant, width: midW, textAlign: 'center'}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={side} height={barH}>
              <Rect x={0} y={0} width={Math.max(1, (r.right / hi) * side)} height={barH}
                rx={shape.extraSmall ?? 4} fill={U.seriesColor(colors, 1)} />
            </Svg>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Tornado chart — the same mirrored geometry, used for sensitivity ranges rather than demographics. */
export function TornadoChart(p: PopulationPyramidChartProps) { return <PopulationPyramidChart {...p} />; }
