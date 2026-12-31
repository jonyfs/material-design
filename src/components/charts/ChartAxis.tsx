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
export const labelTextWidth = (text: string, face?: LabelFace) => Math.ceil(T.labelRoom(String(text), LABEL_CHAR_W, face));

/** A family name, or the metrics of a `labelSmall` the theme changed; undefined is the shipped `labelSmall`. */
export type LabelFace = string | {fontSize: number; letterSpacing: number; fontWeight: string; fontFamily?: string; textTransform?: string} | undefined;

/** Whether these are the metrics of the shipped `labelSmall` token, in the theme's plain face. */
function hasTokenMetrics(l: {fontSize: number; letterSpacing: number; fontWeight: string; fontFamily?: string | undefined}, family: string | undefined) {
  return l.fontSize === 11 && l.letterSpacing === 0.5 && String(l.fontWeight) === '500' && l.fontFamily === family;
}

/**
 * What chart labels are drawn in: the theme's plain typeface, as the `src/rn` Text seam applies it, and its
 * `labelSmall` when that is not the token's (`ThemeProvider typescale`). Pass it to the width helpers so a label is
 * measured as it is painted; undefined (the shipped theme on device, or no ThemeProvider) keeps the shipped one.
 */
export function useLabelFace(): LabelFace {
  const theme = useTheme();
  const {fontFamily: face} = textFace(theme as {typeface?: Record<string, string>});
  const {fontSize = 11, letterSpacing = 0.5, fontWeight = '500', fontFamily = face, textTransform} = theme.typescale.labelSmall as {fontSize?: number; letterSpacing?: number; fontWeight?: string; fontFamily?: string; textTransform?: string};
  if (hasTokenMetrics({fontSize, letterSpacing, fontWeight, fontFamily}, face) && textTransform !== 'uppercase') return face;
  return {fontSize, letterSpacing, fontWeight: String(fontWeight), ...(fontFamily ? {fontFamily} : {}), ...(textTransform ? {textTransform} : {})};
}

/** Height of the row one axis label takes: 16 for the token, more for a larger `labelSmall`. */
export function useLabelLine(): number {
  const {fontSize = 11, lineHeight = 16} = useTheme().typescale.labelSmall;
  return Math.max(16, lineHeight, Math.ceil(fontSize * 1.25));
}

/**
 * Value labels for a y axis. Every chart draws grid lines, and a grid with no numbers on it asks the
 * reader to guess the scale, so the labels sit in the gutter the chart already reserves on the left.
 */
export function YAxisLabels({ticks, toY, gutter, unit = '', side = 'left'}: {ticks: number[]; toY: (v: number) => number; gutter: number; unit?: string; side?: 'left' | 'right'}) {
  const {colors, typescale} = useTheme();
  const labels = T.formatTicks(ticks, {unit});
  const line = useLabelLine();
  return (
    <View pointerEvents="none" style={{position: 'absolute', [side]: 0, top: 0, width: gutter}}>
      {ticks.map((t, i) => (
        <Text key={i} numberOfLines={1}
          style={[typescale.labelSmall, {position: 'absolute', [side === 'left' ? 'left' : 'right']: 0, width: gutter - 6, textAlign: side === 'left' ? 'right' : 'left',
            /* A tall label line at the top gridline would reach above the chart. */
            top: line > 16 ? Math.max(0, toY(t) - line / 2) : toY(t) - line / 2, height: line, lineHeight: line, color: colors.onSurfaceVariant}]}>
          {labels[i]}
        </Text>
      ))}
    </View>
  );
}

/** Whether `face` is the shipped `labelSmall` drawn in capitals, with no metric changed. */
function capitalsOnly(face: LabelFace, family: string | undefined) {
  return typeof face === 'object' && face.textTransform === 'uppercase' && hasTokenMetrics(face, family);
}

/**
 * Category labels under the plot. They are placed at the same x as the data (not spread across the full
 * width, which drifted away from the bars by the gutter), and thinned so they never overlap: with 120
 * points only a handful print, which is what a reader can use anyway.
 */
export function XAxisLabels({labels, xAt, plotWidth, pitch, containerWidth = Infinity}: {labels: string[]; xAt: (i: number) => number; plotWidth: number; pitch: number; containerWidth?: number}) {
  const theme = useTheme();
  const {colors, typescale} = theme;
  const face = useLabelFace();
  const line = useLabelLine();
  const keep = T.thinLabels(labels, plotWidth, LABEL_CHAR_W, face);
  const slot = keep.length > 1 ? Math.max(24, pitch * (keep[1]! - keep[0]!)) : 48;
  /* Centred under its mark, then clamped inside the container so the first and last labels are never cut by the
     edge. Clamping instead of right-aligning keeps the last label from sliding under its neighbour. A changed
     `labelSmall` is wide enough to do that anyway, so its boxes are only as wide as the text and checked, and one
     that collides is left out. Capitals alone do not cost a label: a collision there cuts the labels to their slots,
     kept apart. */
  const fitted: {i: number; left: number; width: number}[] | null = typeof face === 'object'
    ? T.fitLabels(keep.map((i: number) => ({i, center: xAt(i), width: labelTextWidth(labels[i] ?? '', face) + 2})), Number.isFinite(containerWidth) ? containerWidth : Number.MAX_SAFE_INTEGER)
    : null;
  const family = textFace(theme as {typeface?: Record<string, string>}).fontFamily;
  const slots = () => keep.map((i: number) => ({i, left: Math.max(0, Math.min(containerWidth - slot, xAt(i) - slot / 2)), width: slot}));
  const cut = !!fitted && fitted.length < keep.length && capitalsOnly(face, family);
  /* Slots can reach over each other (the clamped ends of a line chart, a last label close to the one before), so
     texts that would meet are cut apart. `fitLabels` boxes already stand 4px apart. */
  const apart = () => T.keepApart(slots().map((b: {i: number; left: number; width: number}) => ({...b, ink: T.labelWidth(labels[b.i] ?? '', T.toFont(face))})));
  const boxes = cut || !fitted ? apart() : fitted;
  return (
    /* The lowest y label is centred on the baseline: a tall one needs more than 6dp above this row. */
    <View pointerEvents="none" style={{height: line, marginTop: Math.max(6, line / 2 - 2)}}>
      {boxes.map(({i, left, width}) => (
        <Text key={i} numberOfLines={1}
          style={[typescale.labelSmall, {position: 'absolute', top: 0, left, width, height: line, lineHeight: line, color: colors.onSurfaceVariant, textAlign: 'center'}]}>
          {labels[i]}
        </Text>
      ))}
    </View>
  );
}

/**
 * What a chart shows with no data, instead of an empty box that looks like a failed render.
 *
 * A chart that returns early with it keys that wrapper `"empty"`. Without the key React reuses the DOM node for the
 * drawn chart, and react-native-web only watches the size of a node that had `onLayout` when it mounted: the width
 * stayed 0 and the chart stayed blank after its data arrived.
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
