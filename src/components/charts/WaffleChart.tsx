import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty} from './ChartAxis';
import {Svg, Path, Circle, Rect, G} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import T from './chartText';
import {ChartLegend} from './DonutChart';

/**
 * Part-to-whole shapes — waffle, pictogram, sunburst, marimekko, radial bar.
 *
 * The donut is here already and it is the weakest of the family: an angle is judged worse than a length
 * or a count. These five each fix a specific limit of it — countable squares instead of judged angles,
 * a hierarchy instead of one level, two dimensions instead of one, many categories instead of a handful.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface WaffleSlice { label?: string; value: number; }
export interface WaffleChartProps {
  slices?: WaffleSlice[];
  columns?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Waffle — a 10×10 grid where each square is one percent.
 *
 * The honest alternative to a pie: a reader COUNTS squares instead of estimating an angle, and counting
 * is exact. 10×10 by default so each square is exactly 1%, which is the property that makes it readable
 * without a legend of numbers. Squares are filled row by row so the boundary between categories is a
 * straight edge rather than a ragged one.
 */
export function WaffleChart({slices = [], columns = 10, rows = 10, cell: cellProp = 14, gap = 3, title, unit = '', emptyText = 'No data to show', accessibilityLabel, style}: WaffleChartProps) {
  const {colors} = useTheme();
  /* `cell` is the largest square. In a container narrower than that grid the squares shrink (still square) so the
     grid fits instead of overflowing; the width is measured, so the first frame uses `cell`. */
  const [box, setBox] = React.useState(0);
  const fit = box > 0 ? (box - gap * Math.max(0, columns - 1)) / Math.max(1, columns) : cellProp;
  const cell = Math.max(1, Math.min(cellProp, Math.floor(fit)));
  const onLayout = (e: any) => setBox(e.nativeEvent.layout.width);
  /* Empty, the room is measured the same way as with data: by an inner row, so padding on `style` is not counted. */
  if (!slices.some(s => s.value > 0)) return <View key="empty" style={[styles.root, style]}><View onLayout={onLayout} /><ChartEmpty height={rows * (cell + gap) - gap} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const cells = columns * rows;
  // Largest-remainder allocation: plain rounding loses or gains squares and the grid stops summing to 100.
  const exact = slices.map(s => (Math.max(0, s.value) / total) * cells);
  const alloc = exact.map(Math.floor);
  let left = cells - alloc.reduce((a, b) => a + b, 0);
  exact.map((e, i) => ({i, r: e - Math.floor(e)})).sort((a, b) => b.r - a.r)
    .forEach(({i}) => { const a = alloc[i]; if (left > 0 && a !== undefined) { alloc[i] = a + 1; left--; } });

  const seq: number[] = [];
  alloc.forEach((n, i) => { for (let k = 0; k < n; k++) seq.push(i); });
  const w = columns * (cell + gap) - gap, h = rows * (cell + gap) - gap;
  // Only parts that draw a square are listed, each in the colour index it is drawn in.
  const legend = T.legendSlices(slices);

  return (
    <View style={[styles.root, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Waffle chart'}. ` + slices.map((s, i) =>
        `${s.label || 'part'}: ${Math.round((s.value / total) * 100)} percent`).join(', ') + `. Total ${total}${unit}.`}>
      {/* The grid's room is measured inside the root, by an empty full-width row: the root's own width includes
          any padding on `style`. */}
      <View onLayout={onLayout} />
      <Svg width={w} height={h}>
        {Array.from({length: cells}, (_, k) => {
          const r = Math.floor(k / columns), c = k % columns;
          const si = seq[k];
          return <Rect key={k} x={c * (cell + gap)} y={h - (r + 1) * (cell + gap) + gap} width={cell} height={cell} rx={3}
            fill={si === undefined ? colors.surfaceContainerHighest : U.seriesColor(colors, si)} />;
        })}
      </Svg>
      {/* Colour alone cannot say which part a square belongs to, so every named part is listed, in its colour, with
          a square key like the marks. */}
      {legend.length ? <ChartLegend style={{marginTop: 8}} distinguishBy="color" swatch="square" series={legend} /> : null}
    </View>
  );
}

export interface PictogramRow { label?: string; value: number; }
export interface PictogramChartProps {
  rows?: PictogramRow[];
  per?: number;
  glyph?: 'circle' | 'square' | 'person';
  size?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Pictogram (isotype) — a countable row of glyphs per category.
 *
 * Its advantage over a bar is that the UNIT is visible: "each circle is 100 people" makes the quantity
 * concrete in a way a bar's axis does not. The classic misuse is scaling one big glyph instead of
 * repeating a fixed-size one, which encodes by area and misleads by the square — so this repeats, and the
 * final partial glyph is clipped rather than shrunk, keeping every whole glyph the same size.
 */
export function PictogramChart({rows = [], per: perProp = 100, glyph = 'circle', size = 16, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: PictogramChartProps) {
  const {colors, typescale} = useTheme();
  // A unit of 0 or less means an infinite row of glyphs (Array.from threw); fall back to the default unit.
  const per = perProp > 0 && Number.isFinite(perProp) ? perProp : 100;
  const gap = 4;
  const maxGlyphs = Math.max(1, ...rows.map(r => Math.ceil(r.value / per)));
  const w = maxGlyphs * (size + gap);

  const draw = (i: number, frac: number, c: string) => {
    const x = i * (size + gap);
    if (glyph === 'square') {
      return <Rect key={i} x={x} y={0} width={size * Math.min(1, frac)} height={size} rx={3} fill={c} />;
    }
    if (glyph === 'person') {
      // A head and shoulders in two primitives, so a pictogram reads as people without an icon font.
      return (
        <G key={i} opacity={frac >= 1 ? 1 : 0.45}>
          <Circle cx={x + size / 2} cy={size * 0.28} r={size * 0.2} fill={c} />
          <Rect x={x + size * 0.22} y={size * 0.52} width={size * 0.56} height={size * 0.46} rx={size * 0.2} fill={c} />
        </G>
      );
    }
    return <Circle key={i} cx={x + size / 2} cy={size / 2} r={(size / 2) * Math.min(1, frac)} fill={c} />;
  };

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Pictogram'}. Each mark is ${per}${unit}. ` +
        rows.map(r => `${r.label || 'row'}: ${r.value}${unit}`).join(', ') + '.'}>
      {rows.map((r, ri) => {
        const n = r.value / per;
        const c = U.seriesColor(colors, ri);
        return (
          <View key={ri} style={{marginBottom: 8}}>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant, marginBottom: 3}]}>{r.label} · {r.value}{unit}</Text>
            <Svg width={w} height={size}>
              {Array.from({length: Math.ceil(n)}, (_, i) => draw(i, Math.min(1, n - i), c))}
            </Svg>
          </View>
        );
      })}
    </View>
  );
}

export interface SunburstNode { label?: string; value?: number; children?: SunburstNode[]; }
export interface SunburstChartProps {
  root?: SunburstNode;
  size?: number;
  rings?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Sunburst — a hierarchy as concentric rings.
 *
 * The radial treemap: same data, and the choice between them is about depth. A treemap uses space better
 * and a sunburst shows ANCESTRY better, because a child's arc sits inside its parent's span. Parent
 * values are summed from children rather than trusted, so a hierarchy whose parents disagree with their
 * own children still renders coherently.
 */
export function SunburstChart({root, size = 200, rings = 3, title, emptyText = 'No data to show', accessibilityLabel, style}: SunburstChartProps) {
  const {colors} = useTheme();
  const cx = size / 2, cy = size / 2, rMax = size / 2 - 2;
  const ringW = rMax / Math.max(1, rings);

  const total = (n?: SunburstNode): number => {
    if (!n) return 0;
    if (n.children?.length) return n.children.reduce((s, c) => s + total(c), 0);
    return Math.max(0, n.value || 0);
  };
  const grand = total(root) || 1;

  const arcs: React.ReactNode[] = [];
  let colourIdx = 0;
  const walk = (node: SunburstNode, depth: number, a0: number, a1: number, inherited?: number) => {
    if (depth >= rings) return;
    const c = inherited ?? colourIdx++;
    if (depth > 0 || node.label) {
      arcs.push(<Path key={`${depth}-${a0.toFixed(3)}`}
        d={U.arcPath(cx, cy, ringW * (depth + 1) - 1, ringW * depth + 1, a0 + 0.004, a1 - 0.004)}
        fill={U.seriesColor(colors, c)} fillOpacity={1 - depth * 0.22} />);
    }
    const kids = node.children || [];
    const sum = kids.reduce((s, k) => s + total(k), 0) || 1;
    let a = a0;
    for (const k of kids) {
      const span = (total(k) / sum) * (a1 - a0);
      walk(k, depth + 1, a, a + span, depth === 0 ? undefined : c);
      a += span;
    }
  };
  if (root) {
    const kids = root.children || [];
    let a = -Math.PI / 2;
    for (const k of kids) {
      const span = (total(k) / grand) * Math.PI * 2;
      walk(k, 0, a, a + span);
      a += span;
    }
  }

  const flat = (root?.children || []).map(k => `${k.label || 'branch'}: ${Math.round((total(k) / grand) * 100)} percent`);
  if (!root) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Sunburst'}. ` + flat.join(', ') + `. Total ${grand}.`}>
      <Svg width={size} height={size}>{arcs}</Svg>
    </View>
  );
}

export interface MarimekkoColumn { label?: string; width: number; parts: {label?: string; value: number}[]; }
export interface MarimekkoChartProps {
  columns?: MarimekkoColumn[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Marimekko (mosaic) — a stacked bar chart whose bar WIDTHS also carry a value.
 *
 * Two dimensions at once: column width is the size of the segment, stack height is its composition.
 * That is what it has over a stacked bar, whose bars are all the same width and therefore imply equal
 * importance. Each column normalises to 100% internally so compositions are comparable across columns of
 * very different sizes.
 */
export function MarimekkoChart({columns = [], height = 220, title, emptyText = 'No data to show', accessibilityLabel, style}: MarimekkoChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const gap = 3, padB = 18;
  const ih = Math.max(0, height - padB);
  const totalW = columns.reduce((s, c) => s + Math.max(0, c.width), 0) || 1;
  const avail = Math.max(0, w - gap * Math.max(0, columns.length - 1));

  /* One colour per part NAME, in order of first appearance, so a part keeps its colour in every column whatever
     its position there, and the legend lists every distinct part. It went by position before: a column with its
     parts in another order recoloured them, and only the first name at each position reached the legend.
     An unnamed part is keyed by its position. */
  const colorKeys: string[] = [];
  const colorIndex = new Map<string, number>(); // key -> its index in colorKeys: a lookup, not a scan per part
  const keyOf = (p: {label?: string | undefined}, pi: number) => (p.label ? `l:${p.label}` : `p:${pi}`);
  columns.forEach(c => c.parts.forEach((p, pi) => {
    const k = keyOf(p, pi);
    if (!colorIndex.has(k)) { colorIndex.set(k, colorKeys.length); colorKeys.push(k); }
  }));
  const colorOf = (p: {label?: string | undefined}, pi: number) => colorIndex.get(keyOf(p, pi)) ?? 0;
  const legend = colorKeys.flatMap((k, index) => (k.startsWith('l:') ? [{label: k.slice(2), index}] : []));

  let x = 0;
  const cols = columns.map(c => {
    const cw = (Math.max(0, c.width) / totalW) * avail;
    const sum = c.parts.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
    let y = 0;
    const parts = c.parts.map((p, pi) => {
      const ph = (Math.max(0, p.value) / sum) * ih;
      const r = {x, y, w: cw, h: ph, ci: colorOf(p, pi)};
      y += ph;
      return r;
    });
    const out = {x, cw, parts, label: c.label};
    x += cw + gap;
    return out;
  });

  if (!columns.some(c => c.width > 0 && c.parts.some(p => p.value > 0))) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]}>
    <View style={{height}} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Marimekko chart'}. ` + columns.map(c => {
        const sum = c.parts.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
        return `${c.label || 'column'}, width ${Math.round((c.width / totalW) * 100)} percent: ` +
          c.parts.map(p => `${p.label || 'part'} ${Math.round((p.value / sum) * 100)} percent`).join(', ');
      }).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={ih}>
          {cols.flatMap(c => c.parts.map(p => (
            <Rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={Math.max(1, p.w)} height={Math.max(1, p.h - 1)} rx={3}
              fill={U.seriesColor(colors, p.ci)} />
          )))}
        </Svg>
      ) : null}
      <View style={{flexDirection: 'row', height: padB}} pointerEvents="none">
        {cols.map((c, i) => (
          <Text key={i} style={[typescale.labelSmall, {color: colors.onSurfaceVariant, width: c.cw + gap, textAlign: 'center'}]} numberOfLines={1}>{c.label}</Text>
        ))}
      </View>
    </View>
      {/* Parts are coloured by name, so the legend names each distinct part once. */}
      {legend.length ? <ChartLegend style={{marginTop: 8}} distinguishBy="color" series={legend} /> : null}
    </View>
  );
}

export interface RadialBarRow { label?: string; value: number; }
export interface RadialBarChartProps {
  rows?: RadialBarRow[];
  size?: number;
  max?: number;
  thickness?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Radial bar — concentric arcs, one per metric.
 *
 * Worth being honest about: this is a decorative encoding. An inner ring is physically shorter than an
 * outer one at the same value, so the comparison is distorted by construction, and a bar chart is more
 * accurate for the same data every time. It is here because progress-ring stacks are a real product
 * pattern and a design system that omits it just gets a worse hand-rolled copy — but the arcs stop at
 * 270° so the ends are unambiguous, and each row prints its number, so the reader never has to rely on
 * arc length alone.
 */
export function RadialBarChart({rows = [], size = 180, max, thickness, unit = '', title, emptyText = 'No data to show', accessibilityLabel, style}: RadialBarChartProps) {
  const {colors, typescale} = useTheme();
  const SWEEP = (270 * Math.PI) / 180;
  const START = -Math.PI / 2;
  const hi = max ?? Math.max(1, ...rows.map(r => r.value));
  const cx = size / 2, cy = size / 2;
  const band = (size / 2 - 6) / Math.max(1, rows.length);
  /* A ring never grows past its own band: with many rows the 4dp floor was wider than the band, so the inner
     rings overlapped and the last ones got a negative inner radius. */
  const th = Math.min(thickness ?? Math.max(4, band * 0.62), Math.max(1, band - 1));

  if (!rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', gap: 12}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Radial bars'}. ` + rows.map(r =>
        `${r.label || 'metric'}: ${r.value}${unit} of ${hi}${unit}`).join(', ') + '.'}>
      <Svg width={size} height={size}>
        {rows.map((r, i) => {
          const rOuter = size / 2 - 6 - band * i;
          const rInner = Math.max(0, rOuter - th);
          const frac = Math.max(0, Math.min(1, r.value / hi));
          return (
            <G key={i}>
              <Path d={U.arcPath(cx, cy, rOuter, rInner, START, START + SWEEP)} fill={colors.surfaceContainerHighest} />
              {frac > 0 ? <Path d={U.arcPath(cx, cy, rOuter, rInner, START, START + SWEEP * frac)} fill={U.seriesColor(colors, i)} /> : null}
            </G>
          );
        })}
      </Svg>
      <View>
        {rows.map((r, i) => (
          <View key={i} style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4}}>
            <View style={{width: 9, height: 9, borderRadius: 3, backgroundColor: U.seriesColor(colors, i)}} />
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{r.label}</Text>
            <Text style={[typescale.labelSmall, {color: colors.onSurface}]}>{r.value}{unit}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
