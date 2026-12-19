import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import T from './chartText';
import {textFace} from '../../theme/typeface.js';

/** Average glyph width of `labelSmall` (11px) in px; deliberately a little wide, see chartText. */
export const LABEL_CHAR_W = 6.4;

/**
 * Width in px a `labelSmall` label needs on one line: measured on the web, estimated by glyph class elsewhere
 * (chartText `labelWidth`), and never below the average-glyph estimate. An average glyph alone cut labels of
 * wide letters ("February", "100%", "WWW") in CI's Linux fonts.
 */
export const labelTextWidth = (text: string, fontFamily?: string) =>
  Math.ceil(Math.max(String(text).length * LABEL_CHAR_W, T.labelWidth(String(text), fontFamily ? {fontFamily} : {})));

/**
 * The face chart labels are drawn in: the theme's plain typeface, as the `src/rn` Text seam applies it. Pass it
 * to the width helpers so a label is measured in the font it is painted in, not the shipped one; undefined
 * (the shipped theme on device, or no ThemeProvider) leaves them on the shipped face.
 */
export function useLabelFace(): string | undefined {
  return textFace(useTheme() as {typeface?: Record<string, string>}).fontFamily;
}

/**
 * Value labels for a y axis. Every chart draws grid lines, and a grid with no numbers on it asks the
 * reader to guess the scale, so the labels sit in the gutter the chart already reserves on the left.
 */
export function YAxisLabels({ticks, toY, gutter, unit = '', side = 'left'}: {ticks: number[]; toY: (v: number) => number; gutter: number; unit?: string; side?: 'left' | 'right'}) {
  const {colors, typescale} = useTheme();
  const labels = T.formatTicks(ticks, {unit});
  return (
    <View pointerEvents="none" style={{position: 'absolute', [side]: 0, top: 0, width: gutter}}>
      {ticks.map((t, i) => (
        <Text key={i} numberOfLines={1}
          style={[typescale.labelSmall, {position: 'absolute', [side === 'left' ? 'left' : 'right']: 0, width: gutter - 6, textAlign: side === 'left' ? 'right' : 'left',
            top: toY(t) - 8, height: 16, lineHeight: 16, color: colors.onSurfaceVariant}]}>
          {labels[i]}
        </Text>
      ))}
    </View>
  );
}

/**
 * Category labels under the plot. They are placed at the same x as the data (not spread across the full
 * width, which drifted away from the bars by the gutter), and thinned so they never overlap: with 120
 * points only a handful print, which is what a reader can use anyway.
 */
export function XAxisLabels({labels, xAt, plotWidth, pitch, containerWidth = Infinity}: {labels: string[]; xAt: (i: number) => number; plotWidth: number; pitch: number; containerWidth?: number}) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const keep = T.thinLabels(labels, plotWidth, LABEL_CHAR_W, face);
  const slot = keep.length > 1 ? Math.max(24, pitch * (keep[1] - keep[0])) : 48;
  return (
    <View pointerEvents="none" style={{height: 16, marginTop: 6}}>
      {keep.map((i: number) => {
        /* Centred under its mark, then clamped inside the container so the first and last labels are
           never cut by the edge. Clamping instead of right-aligning keeps the last label from sliding
           under its neighbour. */
        const left = Math.max(0, Math.min(containerWidth - slot, xAt(i) - slot / 2));
        return (
          <Text key={i} numberOfLines={1}
            style={[typescale.labelSmall, {position: 'absolute', top: 0, left, width: slot, color: colors.onSurfaceVariant, textAlign: 'center'}]}>
            {labels[i]}
          </Text>
        );
      })}
    </View>
  );
}

/**
 * What a chart shows with no data, instead of an empty box that looks like a failed render.
 *
 * As the chart root (the default) it is one `image`, the role the drawn chart has, named by `label`, else by
 * `title` then the message, else by the message alone. Rendered `nested` inside a chart's own `image`
 * wrapper (Bar, Line, Combo, StackedArea) it is plain text: the children of an image are presentational, so a
 * second image there would be dropped or announced twice.
 */
export function ChartEmpty({height = 96, message = 'No data to show', title, label, nested = false}: {height?: number | undefined; message?: string; title?: string | undefined; label?: string | undefined; nested?: boolean}) {
  const {colors, typescale} = useTheme();
  const name = label ?? (title ? `${title}. ${message}` : message);
  return (
    <View {...(nested ? {} : {accessibilityRole: 'image' as const, accessibilityLabel: name})}
      style={{height, alignItems: 'center', justifyContent: 'center'}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{message}</Text>
    </View>
  );
}
