import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import {ChartEmpty, labelTextWidth, useLabelFace} from './ChartAxis';
import {ChartLegend} from './DonutChart';

/**
 * Radial comparison — radar and polar area.
 *
 * Both are easy to misuse and the guardrails are in the components. A radar's axes must share a scale
 * or the enclosed shape means nothing, so `max` is one number for the whole chart rather than per axis.
 * A polar area encodes value as RADIUS but the eye reads AREA, so the radius scales by √value — the same
 * correction the bubble chart makes, and for the same reason.
 */
const styles = StyleSheet.create({root: {alignItems: 'center'}});
/** A finite number; null, undefined and NaN are missing values. */
const num = (v: number | null | undefined): v is number => U.isNum(v);

export interface RadarAxis { label: string; }
export interface RadarChartProps {
  /** Text shown when there are no axes. */
  emptyText?: string;
  axes?: string[];
  /**
   * One value per axis. A missing value (null, NaN) or a series shorter than `axes` is a gap: the outline
   * breaks there and is neither closed nor filled, because joining across it would invent a value.
   */
  series?: {label?: string; data: (number | null)[]}[];
  size?: number;
  max?: number;
  rings?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

export function RadarChart({axes = [], series = [], size = 220, max, rings = 4, fill = true, title, emptyText = 'No data to show', accessibilityLabel, style}: RadarChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const n = axes.length;
  if (!n) return <View key="empty" style={[{width: size}, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const cx = size / 2, cy = size / 2;
  /* The band is the room the widest axis name needs; a long one wraps to a second line inside it. */
  const widest = axes.reduce((m, a) => Math.max(m, labelTextWidth(String(a || ''), face)), 0);
  const band = Math.min(size * 0.26, Math.max(16, widest + 6));
  /* The label box is the band plus 8, set 4 off the spoke tip: reserve all of it so a side label stays inside. */
  const r = Math.max(size * 0.22, size / 2 - band - 12);
  const hi = max ?? Math.max(1, ...series.flatMap(s => s.data.filter(num)));
  const angle = (i: number) => -Math.PI / 2 + (i / Math.max(1, n)) * Math.PI * 2;
  const pt = (i: number, v: number): [number, number] => [cx + (v / hi) * r * Math.cos(angle(i)), cy + (v / hi) * r * Math.sin(angle(i))];

  return (
    <View style={[styles.root, {width: size}, style]}>
      <View style={{width: size, height: size}} accessibilityRole="image"
        accessibilityLabel={accessibilityLabel || `${title || 'Radar chart'}. ` + series.map(s =>
          `${s.label || 'series'}: ` + axes.map((a, i) => `${a} ${num(s.data[i]) ? s.data[i] : 'no value'}`).join(', ')).join('. ') + '.'}>
        <Svg width={size} height={size}>
          <G>
            {Array.from({length: rings}, (_, k) => {
              const rr = ((k + 1) / rings);
              const d = Array.from({length: n}, (_, i) => {
                const p = pt(i, hi * rr);
                return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
              }).join(' ') + ' Z';
              return <Path key={k} d={d} fill="none" stroke={colors.outlineVariant} strokeWidth={1} />;
            })}
            {axes.map((_, i) => {
              const p = pt(i, hi);
              return <SvgLine key={i} x1={cx} y1={cy} x2={p[0]} y2={p[1]} stroke={colors.outlineVariant} strokeWidth={1} />;
            })}
          </G>
          {series.map((s, si) => {
            /* One point per axis; a missing or absent value is null, a gap. Only a complete ring is closed and
               filled. Otherwise the runs are drawn open, and a run that wraps past the last axis joins the first. */
            const pts = axes.map((_, i) => { const v = s.data[i]; return num(v) ? pt(i, v) : null; });
            if (!pts.some(Boolean)) return null;
            const complete = pts.every(Boolean);
            const firstGap = pts.findIndex(p => !p);
            const ordered = complete ? pts : [...pts.slice(firstGap), ...pts.slice(0, firstGap)];
            const d = U.linePath(ordered) + (complete ? ' Z' : '');
            const c = U.seriesColor(colors, si);
            return (
              <G key={si}>
                {fill && complete ? <Path d={d} fill={c} fillOpacity={0.18} /> : null}
                <Path d={d} fill="none" stroke={c} strokeWidth={2.5} strokeLinejoin="round"
                  {...U.dashAttr(si)} />
                {pts.map((p, i) => (p ? <Circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill={c} /> : null))}
              </G>
            );
          })}
        </Svg>
        {/* Anchored by the angle's horizontal sign: right-hand labels grow rightward, left-hand ones
            leftward, top and bottom centre. Without that, the leftmost label overhangs the box. */}
        {axes.map((label, i) => {
          const p = pt(i, hi);
          const cos = Math.cos(angle(i));
          const side = cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center';
          const w = Math.max(28, band + 8);
          /* A long axis name wraps to a second line instead of ending in an ellipsis; the box is centred
             on the spoke tip either way. */
          const oneLine = labelTextWidth(String(label), face) <= w - 4;
          return (
            <Text key={i} numberOfLines={2} pointerEvents="none"
              style={[typescale.labelSmall, {
                position: 'absolute', width: w,
                left: Math.max(0, Math.min(size - w, p[0] + (cos > 0.3 ? 4 : cos < -0.3 ? -w - 4 : -w / 2))),
                top: p[1] - (oneLine ? 8 : 16),
                textAlign: side === 'center' ? 'center' : side,
                color: colors.onSurfaceVariant,
              }]}>{label}</Text>
          );
        })}
      </View>
      {/* Series differ by colour and dash; with more than one, a legend names them. */}
      {series.length > 1 ? (
        <ChartLegend style={{marginTop: 8, justifyContent: 'center'}} distinguishBy="color+dash"
          series={series.map((s, i) => ({label: s.label || `Series ${i + 1}`}))} />
      ) : null}
    </View>
  );
}

/**
 * Polar area — one value per sector, all sectors the same angle, magnitude on radius.
 * Use it for cyclical data (months, hours, compass directions) where the ORDER is circular; for
 * unordered categories a bar chart compares more accurately.
 */
export interface PolarAreaChartProps {
  slices?: {label?: string; value: number}[];
  size?: number;
  rings?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export function PolarAreaChart({slices = [], size = 200, rings = 3, title, emptyText = 'No data to show', accessibilityLabel, style}: PolarAreaChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const n = slices.length;
  /* Each sector is named at the rim, at its mid-angle. Colour alone could not name it, and past six sectors the
     palette repeats. The label band is sized from the longest label, as on the radar. */
  const longest = slices.reduce((m, s) => Math.max(m, labelTextWidth(String(s.label || ''), face)), 0);
  const band = longest ? Math.min(size * 0.26, Math.max(16, longest + 6)) : 0;
  const labelW = band + 8;
  const cx = size / 2, cy = size / 2, rMax = Math.max(size * 0.2, size / 2 - (longest ? labelW + 4 : 6));
  const hi = Math.max(1, ...slices.map(s => s.value));
  const step = (Math.PI * 2) / Math.max(1, n);
  if (!slices.some(s => s.value > 0)) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Polar area chart'}. ` + slices.map(s => `${s.label || 'sector'}: ${s.value}`).join(', ') + '.'}>
      <Svg width={size} height={size}>
        {Array.from({length: rings}, (_, k) => (
          <Circle key={k} cx={cx} cy={cy} r={(rMax * (k + 1)) / rings} fill="none" stroke={colors.outlineVariant} strokeWidth={1} />
        ))}
        {slices.map((s, i) => {
          // √ again: the sector's AREA is what the reader compares.
          const rr = Math.sqrt(Math.max(0, s.value) / hi) * rMax;
          const a0 = -Math.PI / 2 + i * step, a1 = a0 + step - 0.01;
          return <Path key={i} d={U.arcPath(cx, cy, rr, 0, a0, a1)} fill={U.seriesColor(colors, i)} fillOpacity={0.75} />;
        })}
      </Svg>
      {slices.map((s, i) => {
        if (!s.label) return null;
        const a = -Math.PI / 2 + (i + 0.5) * step, cos = Math.cos(a);
        const x = cx + (rMax + 4) * cos, y = cy + (rMax + 4) * Math.sin(a);
        const side = cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center';
        const oneLine = labelTextWidth(s.label, face) <= labelW - 4;
        const left = Math.max(0, Math.min(size - labelW, cos > 0.3 ? x : cos < -0.3 ? x - labelW : x - labelW / 2));
        return (
          <Text key={i} numberOfLines={2} pointerEvents="none" style={[typescale.labelSmall, {position: 'absolute', width: labelW,
            left, top: Math.max(0, Math.min(size - 16, y - (oneLine ? 8 : 16))),
            textAlign: side === 'center' ? 'center' : side, color: colors.onSurfaceVariant}]}>{s.label}</Text>
        );
      })}
    </View>
  );
}

/**
 * Heatmap — a value per cell of a matrix, for density and calendars.
 *
 * Intensity is carried by OPACITY of one role rather than by a rainbow ramp. A multi-hue scale needs
 * the reader to learn an arbitrary order, survives neither colour blindness nor greyscale printing, and
 * would not survive a theme switch either. One hue, light to dark, is ordered by construction.
 */
export interface HeatmapChartProps {
  matrix?: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export function HeatmapChart({matrix = [], rowLabels = [], colLabels = [], cell = 22, gap = 3, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: HeatmapChartProps) {
  const {colors, shape, typescale} = useTheme();
  const rows = matrix.length, cols = matrix[0]?.length || 0;
  const hi = Math.max(1, ...matrix.flat());
  const labelW = rowLabels.length ? 34 : 0;
  const w = labelW + cols * (cell + gap);
  const h = rows * (cell + gap) + (colLabels.length ? 16 : 0);
  const c = colors[accent] || colors.primary;
  if (!matrix.some(r => r.length)) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Heatmap'}. ${rows} by ${cols} cells, values 0 to ${hi}.`}>
      <Svg width={w} height={h}>
        {matrix.map((row, r) => row.map((v, cI) => (
          <Rect key={r + '-' + cI} x={labelW + cI * (cell + gap)} y={(colLabels.length ? 16 : 0) + r * (cell + gap)}
            width={cell} height={cell} rx={shape.extraSmall}
            fill={v > 0 ? c : colors.surfaceContainerHighest}
            fillOpacity={v > 0 ? 0.15 + 0.85 * (v / hi) : 1} />
        )))}
      </Svg>
      {colLabels.length ? (
        <View style={{position: 'absolute', top: 0, left: labelW, flexDirection: 'row'}} pointerEvents="none">
          {colLabels.map((l, i) => (
            <Text key={i} numberOfLines={1}
              style={[typescale.labelSmall, {color: colors.onSurfaceVariant, width: cell + gap, textAlign: 'center'}]}>{l}</Text>
          ))}
        </View>
      ) : null}
      {rowLabels.length ? (
        <View style={{position: 'absolute', top: colLabels.length ? 16 : 0, left: 0}} pointerEvents="none">
          {rowLabels.map((l, i) => (
            <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, height: cell + gap, lineHeight: cell}]}>{l}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
