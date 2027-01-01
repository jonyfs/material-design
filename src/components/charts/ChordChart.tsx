import React from 'react';
import {View, Text, StyleSheet} from '../../rn';
import {ChartEmpty} from './ChartAxis';
import {Svg, Path, Circle, Rect, G, Line as SvgLine} from '../../svg';
import {useTheme} from '../../theme/ThemeProvider';
import U from './chartUtils';

/**
 * Relationship shapes — chord, arc diagram, network, parallel coordinates, scatter matrix.
 *
 * The Sankey here is directional two-column flow. These handle the cases it cannot: everything-to-
 * everything, many variables at once, and pairwise correlation across a whole table.
 */
const styles = StyleSheet.create({root: {alignSelf: 'stretch'}});

export interface ChordLink { from: string; to: string; value: number; }
export interface ChordChartProps {
  nodes?: string[];
  links?: ChordLink[];
  size?: number;
  thickness?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Text shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Chord — flows between every pair of nodes, around a circle.
 *
 * What a Sankey cannot do: a Sankey needs a direction of travel, and a chord handles the symmetric case
 * (trade between regions, traffic between pages) where A→B and B→A both exist. Ribbons are drawn widest
 * first so a large flow cannot bury a small one, and each node's arc is sized by its TOTAL involvement,
 * so the ring itself is a readable summary before any ribbon is followed.
 */
export function ChordChart({nodes = [], links = [], size = 220, thickness = 12, title, emptyText = 'No data to show', accessibilityLabel, style}: ChordChartProps) {
  const {colors, typescale} = useTheme();
  if (!nodes.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={Math.min(size, 120)} message={emptyText} title={title} label={accessibilityLabel} /></View>;
  const cx = size / 2, cy = size / 2;
  const longest = nodes.reduce((m, k) => Math.max(m, String(k || '').length), 0);
  const band = Math.min(size * 0.2, Math.max(14, longest * 5.6 + 4));
  const rOuter = Math.max(size * 0.24, size / 2 - band), rInner = rOuter - thickness;
  const total = links.reduce((s, l) => s + l.value, 0) * 2 || 1;
  const involvement = (k: string) => links.reduce((s, l) => s + (l.from === k ? l.value : 0) + (l.to === k ? l.value : 0), 0);
  const gap = 0.03;
  const spans: Record<string, {a0: number; a1: number; cursor: number}> = {};
  let a = -Math.PI / 2;
  for (const k of nodes) {
    const span = (involvement(k) / total) * (Math.PI * 2 - gap * nodes.length);
    spans[k] = {a0: a, a1: a + span, cursor: a};
    a += span + gap;
  }
  const at = (angle: number, r: number): [number, number] => [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];

  return (
    <View style={[{width: size, height: size}, style]} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Chord diagram'}. ` + links.map(l => `${l.from} and ${l.to}: ${l.value}`).join('. ') + '.'}>
      <Svg width={size} height={size}>
        {[...links].sort((x, y) => y.value - x.value).map((l, i) => {
          const A = spans[l.from], B = spans[l.to];
          if (!A || !B) return null;
          const wA = (l.value / total) * (Math.PI * 2 - gap * nodes.length);
          const a0 = A.cursor, a1 = A.cursor + wA; A.cursor = a1;
          const b0 = B.cursor, b1 = B.cursor + wA; B.cursor = b1;
          const [x0, y0] = at(a0, rInner), [x1, y1] = at(a1, rInner);
          const [x2, y2] = at(b0, rInner), [x3, y3] = at(b1, rInner);
          // Quadratic through the centre: the ribbon bows toward the middle, which is what keeps a dense
          // chord diagram legible instead of a straight-line hairball.
          const d = `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx} ${cy} ${x2.toFixed(1)} ${y2.toFixed(1)}`
            + ` L${x3.toFixed(1)} ${y3.toFixed(1)} Q${cx} ${cy} ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
          return <Path key={i} d={d} fill={U.seriesColor(colors, nodes.indexOf(l.from))} fillOpacity={0.3} />;
        })}
        {nodes.map((k, i) => {
          const sp = spans[k];
          return sp ? <Path key={k} d={U.arcPath(cx, cy, rOuter, rInner, sp.a0, sp.a1)} fill={U.seriesColor(colors, i)} /> : null;
        })}
      </Svg>
      {nodes.map((k, i) => {
        const sp = spans[k];
        if (!sp) return null; // unreachable: spans holds every node
        const mid = (sp.a0 + sp.a1) / 2;
        const [lx, ly] = at(mid, rOuter + 6);
        const cos = Math.cos(mid);
        const w = Math.max(26, band + 6);
        return (
          <Text key={k} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {
              position: 'absolute', width: w,
              left: lx + (cos > 0.3 ? 2 : cos < -0.3 ? -w - 2 : -w / 2),
              top: ly - 8,
              textAlign: cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center',
              color: colors.onSurfaceVariant,
            }]}>{k}</Text>
        );
      })}
    </View>
  );
}

export interface ArcDiagramProps {
  nodes?: string[];
  links?: {from: string; to: string; value?: number}[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Arc diagram — nodes on a line, links as arcs above it.
 *
 * The readable alternative to a force-directed graph when node ORDER means something (sequence, rank,
 * position in a text). Because the nodes never move, two arc diagrams of different data are directly
 * comparable, which is exactly what a force layout cannot promise — its shape depends on its random seed.
 */
export function ArcDiagram({nodes = [], links = [], height = 160, title, emptyText = 'No data to show', accessibilityLabel, style}: ArcDiagramProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padX = 16, baseY = height - 26;
  const iw = Math.max(0, w - padX * 2);
  const x = (i: number) => padX + (iw * i) / Math.max(1, nodes.length - 1);
  const hiV = Math.max(1, ...links.map(l => l.value || 1));

  if (!nodes.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Arc diagram'}. ${nodes.length} nodes, ${links.length} connections.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <SvgLine x1={padX} y1={baseY} x2={padX + iw} y2={baseY} stroke={colors.outlineVariant} strokeWidth={1} />
          {links.map((l, i) => {
            const a = nodes.indexOf(l.from), b = nodes.indexOf(l.to);
            if (a < 0 || b < 0) return null;
            const x0 = x(Math.min(a, b)), x1 = x(Math.max(a, b));
            const r = (x1 - x0) / 2;
            // A true semicircle, so span reads as distance between nodes without a scale.
            const d = `M${x0.toFixed(1)} ${baseY} A${r.toFixed(1)} ${Math.min(r, baseY - 8).toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${baseY}`;
            return <Path key={i} d={d} fill="none" stroke={U.seriesColor(colors, a)} strokeOpacity={0.55}
              strokeWidth={1 + ((l.value || 1) / hiV) * 3} />;
          })}
          {nodes.map((k, i) => <Circle key={k} cx={x(i)} cy={baseY} r={4} fill={U.seriesColor(colors, i)} />)}
        </Svg>
      ) : null}
      <View style={{position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8}} pointerEvents="none">
        {nodes.map(k => <Text key={k} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]} numberOfLines={1}>{k}</Text>)}
      </View>
    </View>
  );
}

export interface NetworkNode { id: string; label?: string; group?: number; weight?: number; }
export interface NetworkChartProps {
  nodes?: NetworkNode[];
  links?: {from: string; to: string}[];
  height?: number;
  iterations?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Network — a force-directed graph, laid out deterministically.
 *
 * The layout is a plain spring simulation run to a FIXED iteration count from a FIXED circular seed, not
 * a random one. That is the whole design decision: a design system cannot ship a component that draws the
 * same data differently on each render, because then no two screenshots, tests, or printouts agree. It
 * costs some layout quality against a randomised annealing schedule and buys reproducibility.
 *
 * Beyond a few dozen nodes any force layout becomes a hairball — an arc diagram or a matrix reads better,
 * and both are in this family for that reason.
 */
export function NetworkChart({nodes = [], links = [], height = 220, iterations = 220, title, emptyText = 'No data to show', accessibilityLabel, style}: NetworkChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);

  const positions = React.useMemo(() => {
    const n = nodes.length;
    if (!n || !w) return [];
    const cx = w / 2, cy = height / 2;
    const R = Math.min(w, height) / 2 - 20;
    // Deterministic seed: nodes evenly on a circle, in declaration order.
    const p = nodes.map((_, i) => ({
      x: cx + R * Math.cos((i / n) * Math.PI * 2),
      y: cy + R * Math.sin((i / n) * Math.PI * 2),
    }));
    const idx = new Map(nodes.map((nd, i) => [nd.id, i]));
    const edges = links.flatMap(l => {
      const a = idx.get(l.from), b = idx.get(l.to);
      if (a == null || b == null) return [];
      const edge: [number, number] = [a, b];
      return [edge];
    });
    const k = Math.sqrt((w * height) / Math.max(1, n)) * 0.5;
    for (let it = 0; it < iterations; it++) {
      const cool = 1 - it / iterations;
      const fx = new Array(n).fill(0), fy = new Array(n).fill(0);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const pi = p[i], pj = p[j];
        if (!pi || !pj) continue; // unreachable: i, j < n = p.length
        let dx = pi.x - pj.x, dy = pi.y - pj.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = (i - j) * 0.1 + 0.1; dy = 0.1; d2 = dx * dx + dy * dy; }
        const rep = (k * k) / d2;
        fx[i] += dx * rep; fy[i] += dy * rep; fx[j] -= dx * rep; fy[j] -= dy * rep;
      }
      for (const [a, b] of edges) {
        const pa = p[a], pb = p[b];
        if (!pa || !pb) continue; // unreachable: edge ends are node indexes
        const dx = pa.x - pb.x, dy = pa.y - pb.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const att = (d * d) / k / d;
        fx[a] -= dx * att; fy[a] -= dy * att; fx[b] += dx * att; fy[b] += dy * att;
      }
      for (let i = 0; i < n; i++) {
        const m = Math.sqrt(fx[i] * fx[i] + fy[i] * fy[i]) || 1;
        const step = Math.min(m, 8 * cool) / m;
        const pi = p[i];
        if (!pi) continue; // unreachable: i < n = p.length
        pi.x = Math.max(14, Math.min(w - 14, pi.x + fx[i] * step));
        pi.y = Math.max(14, Math.min(height - 14, pi.y + fy[i] * step));
      }
    }
    return p;
  }, [nodes, links, w, height, iterations]);

  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  if (!nodes.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Network graph'}. ${nodes.length} nodes, ${links.length} edges.`}>
      {w > 0 && positions.length ? (
        <Svg width={w} height={height}>
          {links.map((l, i) => {
            const a = idx.get(l.from), b = idx.get(l.to);
            if (a == null || b == null) return null;
            const pa = positions[a], pb = positions[b];
            if (!pa || !pb) return null; // unreachable: positions has one entry per node
            return <SvgLine key={i} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
              stroke={colors.outline} strokeWidth={1.2} strokeOpacity={0.55} />;
          })}
          {nodes.map((nd, i) => {
            const pos = positions[i];
            return pos ? (
              <Circle key={nd.id} cx={pos.x} cy={pos.y} r={5 + Math.min(6, (nd.weight || 0))}
                fill={U.seriesColor(colors, nd.group ?? i)} stroke={colors.surface} strokeWidth={1.5} />
            ) : null;
          })}
        </Svg>
      ) : null}
      {positions.length ? nodes.map((nd, i) => {
        const pos = positions[i];
        return pos ? (
          <Text key={nd.id} numberOfLines={1} pointerEvents="none"
            style={[typescale.labelSmall, {
              position: 'absolute', width: 60, textAlign: 'center',
              left: pos.x - 30, top: pos.y + 7,
              color: colors.onSurfaceVariant,
            }]}>{nd.label || nd.id}</Text>
        ) : null;
      }) : null}
    </View>
  );
}

export interface ParallelCoordinatesChartProps {
  dimensions?: string[];
  rows?: {label?: string; values: number[]}[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Parallel coordinates — one vertical axis per variable, one polyline per record.
 *
 * The way to show five or more dimensions at once, where a scatter plot stops at two. Each axis scales
 * INDEPENDENTLY to its own range, which is the only way variables in different units can share a chart —
 * and the thing to know when reading one, since a line's height on one axis says nothing about its height
 * on another. Crossing lines mean negative correlation between neighbouring axes; parallel ones mean
 * positive. That reading is the entire point, and it is why axis ORDER is a real editorial choice.
 */
export function ParallelCoordinatesChart({dimensions = [], rows = [], height = 220, title, emptyText = 'No data to show', accessibilityLabel, style}: ParallelCoordinatesChartProps) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const padX = 30, padT = 16, padB = 22;
  const iw = Math.max(0, w - padX * 2), ih = Math.max(0, height - padT - padB);
  const n = dimensions.length;
  const x = (i: number) => padX + (iw * i) / Math.max(1, n - 1);
  const extents = dimensions.map((_, i): [number, number] => {
    const col = rows.map(r => r.values[i] ?? 0);
    return [Math.min(...col), Math.max(...col)];
  });
  const y = (i: number, v: number) => {
    const [lo, hi] = extents[i] || [0, 1];
    return padT + ih - ((v - lo) / ((hi - lo) || 1)) * ih;
  };

  if (!dimensions.length || !rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty height={height} message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={[styles.root, {height}, style]} onLayout={(e: any) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Parallel coordinates'}. ${rows.length} records across ${n} dimensions: ${dimensions.join(', ')}.`}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {dimensions.map((_, i) => (
            <SvgLine key={i} x1={x(i)} y1={padT} x2={x(i)} y2={padT + ih} stroke={colors.outlineVariant} strokeWidth={1} />
          ))}
          {rows.map((r, ri) => (
            <Path key={ri} d={U.linePath(r.values.slice(0, n).map((v, i) => [x(i), y(i, v)]))}
              fill="none" stroke={U.seriesColor(colors, ri)} strokeWidth={2} strokeOpacity={0.75}
              {...U.dashAttr(ri)} />
          ))}
        </Svg>
      ) : null}
      <View style={{position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6}} pointerEvents="none">
        {dimensions.map(d => <Text key={d} style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]} numberOfLines={1}>{d}</Text>)}
      </View>
    </View>
  );
}

export interface ScatterMatrixChartProps {
  dimensions?: string[];
  rows?: number[][];
  cell?: number;
  gap?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Scatter matrix (SPLOM) — every pair of variables as a small scatter, in a grid.
 *
 * For finding WHICH pair correlates before committing a full chart to it. The diagonal carries the
 * variable name rather than a redundant self-plot, and only the lower triangle is drawn: the upper
 * triangle is the same pairs with the axes swapped, so drawing both doubles the ink and adds nothing.
 */
export function ScatterMatrixChart({dimensions = [], rows = [], cell = 62, gap = 4, title, emptyText = 'No data to show', accessibilityLabel, style}: ScatterMatrixChartProps) {
  const {colors, typescale} = useTheme();
  const n = dimensions.length;
  const size = Math.max(0, n * (cell + gap) - gap);   // no dimensions: a negative width is an invalid <svg>
  const extents = dimensions.map((_, i): [number, number] => {
    const col = rows.map(r => r[i] ?? 0);
    return [Math.min(...col), Math.max(...col)];
  });

  if (!dimensions.length || !rows.length) return <View key="empty" style={[styles.root, style]}><ChartEmpty message={emptyText} title={title} label={accessibilityLabel} /></View>;

  return (
    <View style={style} accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || `${title || 'Scatter plot matrix'}. ${rows.length} records, ${n} variables: ${dimensions.join(', ')}.`}>
      <Svg width={size} height={size}>
        {dimensions.map((_, r) => dimensions.map((__, c) => {
          const ox = c * (cell + gap), oy = r * (cell + gap);
          if (c > r) return null;
          if (c === r) {
            return <Rect key={r + '-' + c} x={ox} y={oy} width={cell} height={cell} rx={6}
              fill={U.seriesColor(colors, r)} fillOpacity={0.16} />;
          }
          const ex = extents[c], ey = extents[r];
          if (!ex || !ey) return null; // unreachable: one extent per dimension
          const [xlo, xhi] = ex, [ylo, yhi] = ey;
          return (
            <G key={r + '-' + c}>
              <Rect x={ox} y={oy} width={cell} height={cell} rx={6} fill={colors.surfaceContainerHighest} fillOpacity={0.5} />
              {rows.map((row, i) => (
                <Circle key={i}
                  cx={ox + 4 + (((row[c] ?? 0) - xlo) / ((xhi - xlo) || 1)) * (cell - 8)}
                  cy={oy + cell - 4 - (((row[r] ?? 0) - ylo) / ((yhi - ylo) || 1)) * (cell - 8)}
                  r={2} fill={U.seriesColor(colors, 0)} fillOpacity={0.7} />
              ))}
            </G>
          );
        }))}
      </Svg>
      <View style={{marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
        {dimensions.map((d, i) => (
          <View key={d} style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            <View style={{width: 8, height: 8, borderRadius: 2, backgroundColor: U.seriesColor(colors, i)}} />
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{d}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
