import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty, labelTextWidth, useLabelFace, useLabelLine} from './ChartAxis';
import type {TextStyle} from 'react-native';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';
import {hexBins} from './hexbin';

/**
 * Dense-scatter and matrix shapes — hexbin, contour, quadrant, Voronoi, adjacency matrix.
 *
 * A scatter plot stops working somewhere around a thousand points: marks overplot and the densest region
 * looks identical to a merely busy one. These four each recover the information overplotting destroys, and
 * the matrix handles the graph case where a node-link diagram becomes a hairball.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface XY { x: number; y: number; }

export interface HexbinChartProps {
  points?: XY[];
  height?: number;
  radius?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Hexbin — the scatter plot's answer to overplotting: count per cell, drawn as intensity.
 *
 * Hexagons rather than squares because a hexagonal lattice has six equidistant neighbours where a square
 * grid has four at one distance and four at another, so hexagonal binning distorts local density less.
 * That is the entire reason the shape is used, and squares would be easier to write.
 */
export function HexbinChart({points = [], height = 200, radius = 11, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: HexbinChartProps) {
  const {colors} = useTheme();
  const [w, setW] = React.useState(0);
  /* A point with a missing coordinate cannot be placed, so it is not counted. */
  const placed = points.filter(p => U.isNum(p.x) && U.isNum(p.y));
  if (!placed.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const pad = 6;
  const iw = Math.max(0, w - pad * 2), ih = Math.max(0, height - pad * 2);
  /* Position is not a proportion, so the domain fits the data: zero forced in put 1000..1010 in one corner cell. */
  const [x0, x1] = U.paddedDomain(placed.map(p => p.x)), [y0, y1] = U.paddedDomain(placed.map(p => p.y));
  const sx = U.scale(x0, x1, pad, pad + iw), sy = U.scale(y0, y1, pad + ih, pad);
  const cells = hexBins(placed.map(p => ({px: sx(p.x), py: sy(p.y)})), {radius, width: w, height});
  const peak = Math.max(1, ...cells.map(b => b.n));
  const hex = (cx: number, cy: number) => Array.from({length: 6}, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  });
  const c = colors[accent] || colors.primary;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Hexbin plot'}. ${placed.length} points in ${cells.length} cells, densest cell ${peak}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {cells.map((b, i) => (
            <Path key={i} d={U.linePath(hex(b.cx, b.cy)) + ' Z'} fill={c} fillOpacity={0.18 + 0.8 * (b.n / peak)} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

export interface ContourChartProps {
  points?: XY[];
  height?: number;
  levels?: number;
  grid?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Contour — 2-D kernel density as nested bands.
 *
 * Drawn as filled level bands rather than traced isolines: a real marching-squares contour needs edge
 * interpolation and case tables, and at the sizes a component library renders, banded cells read the same
 * while staying honest about their resolution. Levels are equal fractions of the peak, so the spacing
 * between bands is itself information about how steeply density falls.
 */
export function ContourChart({points = [], height = 200, levels = 5, grid = 26, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: ContourChartProps) {
  const {colors} = useTheme();
  const [w, setW] = React.useState(0);
  const pad = 6;
  const iw = Math.max(0, w - pad * 2), ih = Math.max(0, height - pad * 2);
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const [x0, x1] = [Math.min(...xs, 0), Math.max(...xs, 1)];
  const [y0, y1] = [Math.min(...ys, 0), Math.max(...ys, 1)];
  const cw = iw / grid, chH = ih / grid;
  const sigma = Math.max(cw, chH) * 1.6;

  const field: number[][] = [];
  let peak = 0;
  for (let r = 0; r < grid; r++) {
    const row: number[] = [];
    field.push(row);
    for (let cI = 0; cI < grid; cI++) {
      const gx = pad + cw * (cI + 0.5), gy = pad + chH * (r + 0.5);
      let v = 0;
      for (const p of points) {
        const px = pad + ((p.x - x0) / ((x1 - x0) || 1)) * iw;
        const py = pad + ih - ((p.y - y0) / ((y1 - y0) || 1)) * ih;
        const d2 = (gx - px) ** 2 + (gy - py) ** 2;
        v += Math.exp(-d2 / (2 * sigma * sigma));
      }
      row.push(v);
      if (v > peak) peak = v;
    }
  }
  const c = colors[accent] || colors.primary;

  if (!points.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Density contour'}. ${points.length} points across ${levels} density bands.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {field.flatMap((row, r) => row.map((v, cI) => {
            const lv = peak > 0 ? Math.floor((v / peak) * levels) : 0;
            if (lv <= 0) return null;
            return <Rect key={r + '-' + cI} x={pad + cw * cI} y={pad + chH * r} width={cw + 0.5} height={chH + 0.5}
              fill={c} fillOpacity={0.14 * lv} />;
          }))}
        </Svg>
      ) : null}
    </View>
  );
}

export interface QuadrantPoint { label?: string; x: number; y: number; }
export interface QuadrantChartProps {
  points?: QuadrantPoint[];
  height?: number;
  xLabel?: string;
  yLabel?: string;
  quadrantLabels?: [string, string, string, string];
  /** Where the vertical divider sits, in data units. Defaults to the middle of the plotted x range (the observed
   *  range, padded evenly), not 0 and not the mean: pass it to split at a fixed score such as a target. */
  midX?: number;
  /** Where the horizontal divider sits, in data units. Defaults to the middle of the plotted y range, as `midX`. */
  midY?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Quadrant — a scatter plot divided into four named regions.
 *
 * A scatter says where things sit; a quadrant chart says what sitting there MEANS, which is the whole
 * point of the form (impact/effort, growth/share). The dividers default to the midpoint of the observed
 * range rather than zero, because these axes are almost always relative scores — and the naming is the
 * editorial act, so `quadrantLabels` is where the interpretation lives, in the caller's words.
 */
export function QuadrantChart({points = [], height = 220, xLabel, yLabel, quadrantLabels, midX, midY, title, emptyText = 'No data to show', accessibilityLabel, style}: QuadrantChartProps) {
  const {colors, shape, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  /* The axis names sit in the gutters, so these grow with the line of a larger `labelSmall`. */
  const line = useLabelLine();
  /* Only the gutter that holds a name grows: all four growing took the whole plot of a small chart. */
  const gutter = 22, named = Math.max(gutter, line + 6);
  const padL = yLabel ? named : gutter, padB = xLabel ? named : gutter, padR = gutter, padT = gutter;
  const iw = Math.max(0, w - padL - padR), ih = Math.max(0, height - padT - padB);
  /* The scores' own range, padded: zero means nothing on a relative score, and forcing it in bunched 1000..1010
     into a sliver at the edge. The default dividers are the middle of that range (the padding is symmetric). */
  const [x0, x1] = U.paddedDomain(points.map(p => p.x));
  const [y0, y1] = U.paddedDomain(points.map(p => p.y));
  const mx = midX ?? (x0 + x1) / 2, my = midY ?? (y0 + y1) / 2;
  const sx = U.scale(x0, x1, padL, padL + iw), sy = U.scale(y0, y1, padT + ih, padT);
  const quad = (p: QuadrantPoint) => (p.y >= my ? (p.x >= mx ? 0 : 1) : (p.x >= mx ? 3 : 2));

  if (!points.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Quadrant chart'}. ` + points.map(p =>
        `${p.label || 'item'}: ${quadrantLabels ? quadrantLabels[quad(p)] : `x ${p.x}, y ${p.y}`}`).join('. ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Rect x={padL} y={padT} width={iw} height={ih} rx={shape.small} fill={colors.surfaceContainerHighest} fillOpacity={0.45} />
          <SvgLine x1={sx(mx)} y1={padT} x2={sx(mx)} y2={padT + ih} stroke={colors.outline} strokeWidth={1} strokeDasharray="4,4" />
          <SvgLine x1={padL} y1={sy(my)} x2={padL + iw} y2={sy(my)} stroke={colors.outline} strokeWidth={1} strokeDasharray="4,4" />
          {points.map((p, i) => (
            <Circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={5} fill={U.seriesColor(colors, quad(p))} />
          ))}
        </Svg>
      ) : null}
      {quadrantLabels ? ([
        {i: 1, s: {left: padL + 4, top: padT + 2, textAlign: 'left'}},
        {i: 0, s: {right: padR + 4, top: padT + 2, textAlign: 'right'}},
        {i: 2, s: {left: padL + 4, bottom: padB + 2, textAlign: 'left'}},
        {i: 3, s: {right: padR + 4, bottom: padB + 2, textAlign: 'right'}},
      ] as {i: number; s: TextStyle}[]).map(({i, s}) => (
        <Text key={i} numberOfLines={1} pointerEvents="none"
          style={[typescale.labelSmall, {position: 'absolute', color: colors.onSurfaceVariant, ...s}]}>{quadrantLabels[i]}</Text>
      )) : null}
      {/* The axis names sit in the gutters: x centred under the plot, y turned to run up its left side. */}
      {xLabel ? (
        <Text numberOfLines={1} pointerEvents="none" style={[typescale.labelSmall, {position: 'absolute', left: padL, right: padR, height: line, lineHeight: line,
          bottom: 3, textAlign: 'center', color: colors.onSurfaceVariant}]}>{xLabel}</Text>
      ) : null}
      {yLabel && ih > 0 ? (
        <Text numberOfLines={1} pointerEvents="none" style={[typescale.labelSmall, {position: 'absolute', width: ih, height: line, lineHeight: line,
          left: padL / 2 - ih / 2, top: padT + ih / 2 - line / 2, textAlign: 'center', transform: [{rotate: '-90deg'}], color: colors.onSurfaceVariant}]}>{yLabel}</Text>
      ) : null}
    </View>
  );
}

export interface VoronoiChartProps {
  points?: QuadrantPoint[];
  height?: number;
  cell?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Voronoi — the region closest to each point.
 *
 * For catchment questions: which depot, store, or server owns each part of the space. Computed by nearest-
 * neighbour over a coarse raster rather than by Fortune's sweepline, and the raster resolution is the
 * `cell` prop precisely so the approximation is visible in the API rather than hidden behind a promise of
 * exact edges this does not deliver.
 */
export function VoronoiChart({points = [], height = 200, cell = 6, title, emptyText = 'No data to show', accessibilityLabel, style}: VoronoiChartProps) {
  const {colors} = useTheme();
  const [w, setW] = React.useState(0);
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const [x0, x1] = [Math.min(...xs, 0), Math.max(...xs, 1)];
  const [y0, y1] = [Math.min(...ys, 0), Math.max(...ys, 1)];
  const sx = U.scale(x0, x1, 8, Math.max(9, w - 8)), sy = U.scale(y0, y1, height - 8, 8);
  const px = points.map(p => [sx(p.x), sy(p.y)]);

  const tiles: React.ReactNode[] = [];
  if (w > 0 && px.length) {
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < w; x += cell) {
        let best = 0, bd = Infinity;
        for (let i = 0; i < px.length; i++) {
          const pt = px[i];
          if (!pt) continue; // unreachable: i < px.length
          const d = (pt[0] - x - cell / 2) ** 2 + (pt[1] - y - cell / 2) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
        tiles.push(<Rect key={x + '-' + y} x={x} y={y} width={cell + 0.5} height={cell + 0.5}
          fill={U.seriesColor(colors, best)} fillOpacity={0.32} />);
      }
    }
  }

  if (!points.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Voronoi regions'}. ${points.length} sites: ` + points.map(p => p.label || 'site').join(', ') + '.'}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {tiles}
          {px.map((p, i) => <Circle key={'p' + i} cx={p[0]} cy={p[1]} r={4} fill={U.seriesColor(colors, i)} stroke={colors.surface} strokeWidth={1.5} />)}
        </Svg>
      ) : null}
    </View>
  );
}

export interface MatrixChartProps {
  nodes?: string[];
  links?: {from: string; to: string; value?: number}[];
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Adjacency matrix — the graph as a grid.
 *
 * The reason to prefer it over a node-link diagram past a few dozen nodes: a matrix has no edge crossings
 * at all, so density and clustering stay readable exactly where a force layout becomes a hairball. The
 * cost is that paths are hard to trace, which is why both forms exist. The diagonal is drawn as a marker
 * rather than left blank, so a reader can see where it runs.
 */
export function MatrixChart({nodes = [], links = [], cell = 20, gap = 2, accent = 'primary', title, emptyText = 'No data to show', accessibilityLabel, style}: MatrixChartProps) {
  const {colors, typescale} = useTheme();
  const face = useLabelFace();
  const labelW = 52;
  const n = nodes.length;
  /* Room for the longest column name read upward (at most the 52dp the row names get), plus a 4dp gap to the grid. */
  const headerH = Math.min(labelW, Math.max(...nodes.map(k => labelTextWidth(String(k), face)), 0) + 6) + 4;
  const size = Math.max(0, n * (cell + gap) - gap);
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const grid = nodes.map(() => new Array(n).fill(0));
  let peak = 1;
  for (const l of links) {
    const a = idx.get(l.from), b = idx.get(l.to);
    if (a == null || b == null) continue;
    const v = l.value ?? 1;
    const rowA = grid[a], rowB = grid[b];
    if (!rowA || !rowB) continue; // unreachable: idx values are node positions, below n
    rowA[b] = v; rowB[a] = v;
    if (v > peak) peak = v;
  }
  const c = colors[accent] || colors.primary;

  if (!nodes.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Adjacency matrix'}. ${n} nodes, ${links.length} connections.`}>
      {/* Column names, turned to read upward, each over its own column: only the rows were named, so a cell
          could be read along its row but not up its column. */}
      <View style={{flexDirection: 'row', marginLeft: labelW, height: headerH}}>
        {nodes.map(k => (
          <View key={k} style={{width: cell + gap, height: headerH}}>
            <View style={{position: 'absolute', width: headerH - 4, height: cell, left: cell / 2 - (headerH - 4) / 2,
              top: (headerH - 4) / 2 - cell / 2, transform: [{rotate: '-90deg'}]}}>
              <Text testID="matrix-col" numberOfLines={1} style={[typescale.labelSmall, {width: headerH - 4, lineHeight: cell,
                textAlign: 'left', color: colors.onSurfaceVariant}]}>{k}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={{flexDirection: 'row'}}>
        <View style={{width: labelW}}>
          {nodes.map(k => (
            <Text key={k} numberOfLines={1} style={[typescale.labelSmall, {color: colors.onSurfaceVariant,
              height: cell + gap, lineHeight: cell, textAlign: 'right', paddingRight: 6}]}>{k}</Text>
          ))}
        </View>
        <Svg width={size} height={size}>
          {grid.flatMap((row, r) => row.map((v, cI) => (
            <Rect key={r + '-' + cI} x={cI * (cell + gap)} y={r * (cell + gap)} width={cell} height={cell} rx={3}
              fill={r === cI ? colors.outlineVariant : v > 0 ? c : colors.surfaceContainerHighest}
              fillOpacity={r === cI ? 1 : v > 0 ? 0.25 + 0.75 * (v / peak) : 1} />
          )))}
        </Svg>
      </View>
    </View>
  );
}
