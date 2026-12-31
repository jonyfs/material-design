import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, YAxisLabels, LABEL_CHAR_W, useLabelFace} from './ChartAxis';
import T from './chartText';
import {Svg, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

/**
 * Ranges and targets — candlestick, bullet, gantt.
 *
 * All three draw a SPAN rather than a point, which is the thing the line/bar set cannot express: an
 * interval with two meaningful ends.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

/** Shortest a row may get when `height` is shared between rows: a labelSmall line plus a little air. */
const MIN_ROW = 20;

export interface Candle { o: number; h: number; l: number; c: number; label?: string; }
export interface CandlestickChartProps {
  candles?: Candle[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Candlestick — open, high, low, close.
 *
 * Up and down take `tertiary` and `error` rather than the green/red convention, because green/red is
 * the single worst pairing for the most common form of colour blindness and this system has no green
 * role to begin with. Direction is also carried by the body being HOLLOW when up and filled when down,
 * so the encoding survives without colour at all.
 */
export function CandlestickChart({candles = [], height = 200, title, emptyText = 'No data to show', accessibilityLabel, style}: CandlestickChartProps) {
  const {colors} = useTheme();
  const face = useLabelFace();
  const [w, setW] = React.useState(0);
  if (!candles.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  /* Prices are not proportions, so the scale spans the data rather than starting at zero: anchored at zero a
     1000-1010 week was a flat band and the summary announced a low of 0 that no candle reached. */
  const dataLo = Math.min(...candles.map(c => c.l)), dataHi = Math.max(...candles.map(c => c.h));
  const lo = dataLo, hi = dataHi > dataLo ? dataHi : dataLo + 1;
  const yTicks = U.ticks(lo, hi, 4);
  /* The gutter grows to the widest price label: a fixed 40dp clipped "1007.5" to "100…". */
  const padL = Math.max(40, T.tickLabelWidth(T.formatTicks(yTicks), LABEL_CHAR_W, face)), padR = 8, padT = 10, padB = 10;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  const sy = U.scale(lo, hi, padT + ih, padT);
  const slot = iw / Math.max(1, candles.length);
  const bw = Math.min(14, slot * 0.6);

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Candlestick chart'}. ${candles.length} periods, low ${dataLo}, high ${dataHi}, closing at ${candles[candles.length - 1]?.c}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {yTicks.map((t, i) => (
            <SvgLine key={'g' + i} x1={padL} y1={sy(t)} x2={padL + iw} y2={sy(t)} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {candles.map((c, i) => {
            const cx = padL + slot * i + slot / 2;
            const up = c.c >= c.o;
            const col = up ? colors.tertiary : colors.error;
            const yTop = sy(Math.max(c.o, c.c)), yBot = sy(Math.min(c.o, c.c));
            return (
              <G key={i}>
                <SvgLine x1={cx} y1={sy(c.h)} x2={cx} y2={sy(c.l)} stroke={col} strokeWidth={1.5} />
                <Rect x={cx - bw / 2} y={yTop} width={bw} height={Math.max(1.5, yBot - yTop)} rx={2}
                  fill={up ? colors.surface : col} stroke={col} strokeWidth={1.5} />
              </G>
            );
          })}
        </Svg>
      ) : null}
      {/* The gutter is reserved for these: a grid with no values on it leaves the price to guesswork. */}
      {w > 0 ? <YAxisLabels ticks={yTicks} toY={sy} gutter={padL} /> : null}
    </View>
  );
}

export interface BulletRow { label?: string; value: number; target?: number; ranges?: number[]; }
export interface BulletChartProps {
  rows?: BulletRow[];
  max?: number;
  unit?: string;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Bullet — a measure against a target and qualitative bands, in one line per metric.
 *
 * The replacement for a row of gauges: a gauge spends a whole circle on one number, and five gauges
 * cannot be compared because their scales are separate. Bullets stack, share a scale, and put the
 * target where the eye can check it in one pass.
 */
export function BulletChart({rows = [], max, unit = '', accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: BulletChartProps) {
  const {colors, shape, typescale} = useTheme();
  // Stacked metrics against their own targets — the comparison is measure-to-target, not row-to-row, so
  // one role. A fourth row was landing on `error` and reading as a failing metric.
  const measure = colors[accent] || colors.primary;
  const [w, setW] = React.useState(0);
  const labelW = 96, barH = 18, gap = 14;
  const hi = max ?? Math.max(1, ...rows.flatMap(r => [r.value, r.target || 0, ...(r.ranges || [])]));
  const iw = Math.max(0, w - labelW - 8);
  const sx = (v: number) => (Math.max(0, Math.min(hi, v)) / hi) * iw;

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Bullet chart'}. ` + rows.map(r =>
        `${r.label || 'metric'}: ${r.value}${unit}` + (r.target != null ? `, target ${r.target}${unit}` : '')).join('. ') + '.'}>
      {rows.map((r, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginBottom: gap}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{r.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={barH}>
              {(r.ranges || []).map((b, bi, arr) => (
                <Rect key={bi} x={0} y={0} width={sx(b)} height={barH} rx={shape.extraSmall}
                  fill={colors.onSurface} fillOpacity={0.05 + 0.05 * (arr.length - bi)} />
              ))}
              <Rect x={0} y={barH * 0.28} width={sx(r.value)} height={barH * 0.44} rx={3} fill={measure} />
              {r.target != null ? (
                <Rect x={Math.max(0, sx(r.target) - 1.5)} y={1} width={3} height={barH - 2} rx={1.5} fill={colors.onSurface} />
              ) : null}
            </Svg>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export interface GanttTask { label?: string; start: number; end: number; row?: number; }
export interface GanttChartProps {
  tasks?: GanttTask[];
  height?: number;
  min?: number;
  max?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Gantt / range bar — spans on a shared timeline. `start` and `end` are plain numbers, so the caller
 * decides whether the axis is days, sprints or milliseconds; a component that insisted on Date objects
 * would be useless for the range-bar case, which is the same geometry with no calendar behind it.
 */
export function GanttChart({tasks = [], height, min, max, title, emptyText = 'No data to show', accessibilityLabel, style}: GanttChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const labelW = 110, rowH = height ? Math.max(MIN_ROW, height / Math.max(1, tasks.length)) : 26;
  const barH = Math.min(rowH - 8, 28);
  /* The axis spans the tasks, not zero to the last end: `start` may be an epoch millisecond, and anchored at
     zero a ten-day task in 2026 was a 3dp sliver at the right edge. */
  const lo = min ?? (tasks.length ? Math.min(...tasks.map(t => t.start)) : 0);
  const hi = max ?? (tasks.length ? Math.max(...tasks.map(t => t.end)) : 1);
  const iw = Math.max(0, w - labelW - 8);
  const sx = (v: number) => ((v - lo) / ((hi - lo) || 1)) * iw;

  if (!tasks.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Timeline'}. ` + tasks.map(t =>
        `${t.label || 'task'}: ${t.start} to ${t.end}`).join('. ') + '.'}>
      {tasks.map((t, i) => (
        <View key={i} style={{flexDirection: 'row', alignItems: 'center', height: rowH}}>
          <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant, width: labelW}]} numberOfLines={1}>{t.label}</Text>
          {w > 0 ? (
            <Svg width={iw} height={barH}>
              <Rect x={0} y={0} width={iw} height={barH} rx={shape.extraSmall} fill={colors.surfaceContainerHighest} />
              <Rect x={sx(t.start)} y={0} width={Math.max(3, sx(t.end) - sx(t.start))} height={barH}
                rx={shape.extraSmall ?? 4} fill={U.seriesColor(colors, t.row ?? i)} />
            </Svg>
          ) : null}
        </View>
      ))}
    </View>
  );
}
