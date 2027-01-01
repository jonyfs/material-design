import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty} from './ChartAxis';
import {Svg, Path, G, Rect} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

/**
 * Donut and gauge — the two shapes that read an angle rather than a length.
 *
 * A donut is only honest for parts of ONE whole, so this component normalises: values are shown as
 * percentages of their own sum and the sum is stated in the accessible summary. If the caller's data
 * are not parts of a whole, a bar chart is the correct component and the donut will quietly mislead.
 *
 * There is no pie variant on purpose. A pie is a donut with the hole closed, and the hole is what makes
 * the centre available for the total — the one number a reader of a part-to-whole chart actually wants.
 * `thickness` can go to 1 if a solid disc is genuinely required.
 *
 * Segments are separated by a hairline gap in `surface` rather than by a stroke, so adjacent segments
 * stay distinct at any theme without inventing a border colour.
 */
export interface DonutSlice { label?: string; value: number; }
export interface DonutChartProps {
  slices?: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

const styles = StyleSheet.create({
  wrap: {alignItems: 'center', justifyContent: 'center'},
  center: {position: 'absolute', alignItems: 'center', justifyContent: 'center'},
});

/**
 * Centre-label type for a ring chart, scaled off the ring's diameter.
 *
 * A donut or gauge writes its value into the hole, and the hole is a fraction of `size` — so a type
 * role that reads well at the default 160px box overflows the arc at 72px, where 24px glyphs are a
 * third of the whole chart. The rule is proportional (15% of the box for the value, 8.5% for the
 * label) and capped at the role's own size, so every chart at or above the default keeps the
 * designed ramp untouched and only small ones step down. Floors keep a tiny gauge legible rather
 * than merely contained.
 *
 * It lives here rather than in `chartUtils.js` on purpose: both readers are in this file, and a
 * cross-module helper would buy nothing while adding a scope binding that has to stay in step.
 */
function centerTypeFor(size: number, typescale: Record<string, {fontSize?: number | undefined}>) {
  const roleValue = typescale?.headlineSmall?.fontSize || 24;
  const roleLabel = typescale?.labelMedium?.fontSize || 12;
  const v = Math.max(13, Math.min(roleValue, Math.round(size * 0.15)));
  const l = Math.max(9, Math.min(roleLabel, Math.round(size * 0.085)));
  return {
    value: {fontSize: v, lineHeight: Math.round(v * 1.25)},
    label: {fontSize: l, lineHeight: Math.round(l * 1.33)},
  };
}

export function DonutChart({
  slices = [], size = 160, thickness = 0.38, centerLabel, centerValue, unit = '', title,
  emptyText = 'No data to show', accessibilityLabel, style,
}: DonutChartProps) {
  const {colors, typescale} = useTheme();
  if (!slices.some(s => s.value > 0)) return <View key="empty" style={[styles.wrap, style]}><ChartEmpty height={size} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
  const cx = size / 2, cy = size / 2;
  const rOuter = size / 2 - 2;
  const rInner = rOuter * (1 - Math.min(0.95, Math.max(0.05, thickness)));
  const GAP = total > 0 && slices.length > 1 ? 0.018 : 0;   // radians, keeps neighbours legibly apart

  let a = -Math.PI / 2;
  const arcs = slices.map((s, i) => {
    const frac = total > 0 ? Math.max(0, s.value) / total : 0;
    const a0 = a + GAP / 2, a1 = a + frac * Math.PI * 2 - GAP / 2;
    a += frac * Math.PI * 2;
    if (a1 <= a0) return null;
    return <Path key={i} d={U.arcPath(cx, cy, rOuter, rInner, a0, a1)} fill={U.seriesColor(colors, i)} />;
  });

  /* Never reached without a positive slice: that returns the empty state above, which names itself
     `<title>. <emptyText>`. So `total` is above zero here and there is no 'No data.' branch. */
  const label = accessibilityLabel || (title ? title + '. ' : '')
    + slices.map(s => `${s.label || 'slice'}: ${s.value}${unit}, ${Math.round((s.value / total) * 100)} percent`).join('. ') + `. Total ${total}${unit}.`;
  const centerType = centerTypeFor(size, typescale);

  return (
    <View style={[styles.wrap, {width: size, height: size}, style]} accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={size} height={size}>
        <G>{total > 0 ? arcs : (
          <Path d={U.arcPath(cx, cy, rOuter, rInner, -Math.PI / 2, Math.PI * 1.5 - 0.001)} fill={colors.surfaceContainerHighest} />
        )}</G>
      </Svg>
      {centerValue || centerLabel ? (
        <View style={styles.center} pointerEvents="none">
          {centerValue ? <Text style={[typescale.headlineSmall, centerType.value, {color: colors.onSurface}]}>{centerValue}</Text> : null}
          {centerLabel ? <Text style={[typescale.labelMedium, centerType.label, {color: colors.onSurfaceVariant}]}>{centerLabel}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Gauge — one value against a range, drawn as a 240° arc.
 *
 * 240° rather than a full circle because an open arc has unambiguous ends: a reader can see where the
 * scale starts and stops. A full ring makes 0% and 100% the same position.
 */
export interface GaugeChartProps {
  value?: number;
  min?: number;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  unit?: string;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export function GaugeChart({
  value = 0, min = 0, max = 100, size = 160, thickness = 0.22, label, unit = '',
  accent = 'primary', accessibilityLabel, style,
}: GaugeChartProps) {
  const {colors, typescale} = useTheme();
  const SWEEP = (240 * Math.PI) / 180;
  const START = Math.PI / 2 + (Math.PI * 2 - SWEEP) / 2;
  const frac = Math.max(0, Math.min(1, (value - min) / ((max - min) || 1)));
  const cx = size / 2, cy = size / 2, rOuter = size / 2 - 2;
  const rInner = rOuter * (1 - thickness);
  const centerType = centerTypeFor(size, typescale);
  return (
    <View
      style={[styles.wrap, {width: size, height: size}, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{min, max, now: value}}
      accessibilityLabel={accessibilityLabel || `${label || 'Gauge'}: ${value}${unit} of ${max}${unit}`}>
      <Svg width={size} height={size}>
        <Path d={U.arcPath(cx, cy, rOuter, rInner, START, START + SWEEP)} fill={colors.surfaceContainerHighest} />
        {frac > 0 ? <Path d={U.arcPath(cx, cy, rOuter, rInner, START, START + SWEEP * frac)} fill={colors[accent] || colors.primary} /> : null}
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={[typescale.headlineSmall, centerType.value, {color: colors.onSurface}]}>{value}{unit}</Text>
        {label ? <Text style={[typescale.labelMedium, centerType.label, {color: colors.onSurfaceVariant}]} numberOfLines={1}>{label}</Text> : null}
      </View>
    </View>
  );
}

/**
 * Legend — shared by every chart, and the reason series colours live in one module.
 *
 * Carries the dash pattern as well as the swatch, so it matches what the line chart actually drew. A
 * legend that shows only colour while the chart also encodes with dashes teaches the reader the wrong
 * key.
 */
export interface ChartLegendProps {
  series?: {label?: string; value?: string; /** Colour and dash slot; defaults to the entry's position. */ index?: number}[];
  distinguishBy?: 'color' | 'color+dash';
  /** Shape of the key: a line (line and area charts, default) or a square for charts whose marks are squares
   *  (waffle). A square has no dash, so it suits `distinguishBy="color"`. */
  swatch?: 'line' | 'square';
  style?: object;
}

export function ChartLegend({series = [], distinguishBy = 'color+dash', swatch = 'line', style}: ChartLegendProps) {
  const {colors, typescale} = useTheme();
  return (
    <View style={[{flexDirection: 'row', flexWrap: 'wrap', gap: 16}, style]} accessibilityRole="list">
      {series.map((s, i) => {
        const slot = s.index ?? i;
        const c = U.seriesColor(colors, slot);
        const dash = distinguishBy === 'color+dash' ? U.seriesDash(slot) : null;
        return (
          <View key={i} accessibilityRole="listitem" style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            {swatch === 'square' ? (
              <Svg width={10} height={10}><Rect x={0} y={0} width={10} height={10} rx={2} fill={c} /></Svg>
            ) : (
              <Svg width={18} height={10}>
                <Path d="M1 5 L17 5" stroke={c} strokeWidth={3} strokeLinecap="round"
                  {...(dash ? {strokeDasharray: dash.join(',')} : {})} />
              </Svg>
            )}
            <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{s.label}</Text>
            {s.value ? <Text style={[typescale.labelMedium, {color: colors.onSurface}]}>{s.value}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}
