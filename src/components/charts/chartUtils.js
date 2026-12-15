/**
 * Shared chart maths and the series palette.
 *
 * Not a component — no `.d.ts`, so the compiler treats it as a plain module. It exists because scales,
 * path building and the series palette are the parts every chart would otherwise reimplement slightly
 * differently, and charts that disagree about their own palette are worse than no charts.
 *
 * THE PALETTE IS THE DESIGN DECISION HERE. M3 publishes no chart palette, so the temptation is to invent
 * six colours — which breaks the moment someone switches to one of the 101 palette themes. These series
 * are ROLES instead, so a chart repaints with its theme like everything else.
 *
 * Every entry is a FOREGROUND role, and that is the correction that matters. `primaryContainer` was slot
 * five and it is a container role — a background tint by design — measuring 1.12:1 against the card it
 * sits on, well under the 3:1 WCAG 1.4.11 asks of a graphical object. In a treemap it read as a hole in
 * the layout rather than as a cell. It was also a tint of slot one, so it was simultaneously the least
 * visible entry and a hue duplicate.
 *
 * INDEX THIS BY SERIES, NOT BY CATEGORY. Per-category colour is right only where the categories ARE the
 * series — treemap, waffle, funnel, marimekko, sunburst, a violin per group. For a ranking, a set of
 * measurements, or metrics against targets, every row is the SAME quantity and shares one role: indexing
 * per row consumed several semantic roles and put `error` on the fourth row, which in M3 means error, so
 * a revenue ranking asserted that its fourth channel was broken. Those charts take an `accent` instead.
 *
 * Ordering is by SEPARATION, not by hue alone — an earlier version of this comment claimed hue distance
 * and the measurement does not support it: M3's accent hues cluster at 300, 303, 306 and 360, so only
 * primary→tertiary is a real hue jump. The rest separate by value, which is why slots five and six are a
 * mid neutral and a very dark red-brown rather than two more mid-tone accents. Measured against
 * `surface-container`: 5.60, 5.62, 5.61, 5.69, 8.13, 14.87 — all clear 3:1.
 */

/** Series colours as role names, resolved against whatever theme is active. */
export const SERIES_ROLES = ['primary', 'tertiary', 'secondary', 'error', 'onSurfaceVariant', 'onTertiaryContainer'];

/**
 * Dash patterns, one per series, so a line chart does not rely on colour ALONE to distinguish series —
 * the WCAG 1.4.1 requirement, and the one chart libraries most often miss. Solid first, because a
 * single-series chart should not look dashed for no reason.
 */
export const SERIES_DASH = [null, [6, 4], [2, 3], [10, 4, 2, 4], [4, 4], [1, 3]];

export const seriesColor = (colors, i) => colors[SERIES_ROLES[i % SERIES_ROLES.length]] || colors.primary;
/** @param {number} i @returns {number[] | null} */
export const seriesDash = (i) => SERIES_DASH[i % SERIES_DASH.length];
/**
 * The dash attribute of series `i` as props to spread: `{}` for a solid series, so no `strokeDasharray={undefined}`
 * is passed (the strict `exactOptionalPropertyTypes` flag rejects an explicit undefined on an SVG prop).
 * @param {number} i
 * @returns {{strokeDasharray?: string}}
 */
export const dashAttr = (i) => {
  const dash = seriesDash(i);
  return dash ? {strokeDasharray: dash.join(',')} : {};
};

/**
 * Min and max across every series, padded so a flat line does not divide by zero.
 * @param {Array<{data: number[]}>} series
 * @param {{baseline?: boolean}} [options]
 * @returns {[number, number]}
 */
export function extent(series, {baseline = true} = {}) {
  let lo = Infinity, hi = -Infinity;
  for (const s of series) for (const v of s.data) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (!isFinite(lo)) { lo = 0; hi = 1; }
  if (baseline && lo > 0) lo = 0;          // bars and areas read as proportions, so they start at zero
  if (lo === hi) { hi = lo + 1; }
  return [lo, hi];
}

/** A value → pixel mapper for one axis. */
export const scale = (lo, hi, px0, px1) => (v) => px0 + ((v - lo) / (hi - lo)) * (px1 - px0);

/**
 * `M x y L x y …` through the points.
 * @param {number[][]} pts
 */
export function linePath(pts) {
  return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ');
}

/**
 * A Catmull-Rom spline expressed as cubic béziers, for `curve="smooth"`.
 * Tension 0.5 is the standard Catmull-Rom; higher overshoots, which on a chart invents data.
 * @param {number[][]} pts
 * @param {number} [tension]
 */
export function smoothPath(pts, tension = 0.5) {
  if (pts.length < 3) return linePath(pts);
  let d = 'M' + pts[0][0].toFixed(2) + ' ' + pts[0][1].toFixed(2);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;
    d += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

/**
 * Closes a line down to the baseline so it can be filled as an area.
 * @param {string} d
 * @param {number[][]} pts
 * @param {number} baselineY
 */
export const areaPath = (d, pts, baselineY) =>
  d + ` L${pts[pts.length - 1][0].toFixed(2)} ${baselineY.toFixed(2)} L${pts[0][0].toFixed(2)} ${baselineY.toFixed(2)} Z`;

/** An SVG arc segment of a ring, for donuts and gauges. */export function arcPath(cx, cy, rOuter, rInner, a0, a1) {
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(rOuter, a0), [x1, y1] = p(rOuter, a1);
  const [x2, y2] = p(rInner, a1), [x3, y3] = p(rInner, a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${rOuter} ${rOuter} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
    + ` L${x2.toFixed(2)} ${y2.toFixed(2)} A${rInner} ${rInner} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`;
}

/**
 * Linear-interpolated quantile `q` (0..1) of an ascending array. An empty array has no quantile: NaN
 * (the BoxPlotChart this was lifted from returned `undefined` there, then threw on `.toFixed`).
 * @param {number[]} sorted
 * @param {number} q
 * @returns {number}
 */
export function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
  const lower = sorted[base], upper = sorted[base + 1];
  if (lower === undefined) return NaN;
  return upper !== undefined ? lower + rest * (upper - lower) : lower;
}

/** Rounded "nice" ticks, so a y-axis reads 0/25/50 rather than 0/23.7/47.4. */
export function ticks(lo, hi, count = 4) {
  const raw = (hi - lo) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || mag * 10;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

/**
 * A one-sentence description of the data, used as the chart's accessible name when the caller gives
 * none. A chart with no text alternative is invisible to a screen reader, and "chart" as a label is the
 * same as nothing — this at least carries the shape of the data.
 */
/**
 * @param {Array<{label?: string, data: number[]}>} series
 * @param {{title?: string | undefined, unit?: string}} [options]
 */
export function summarise(series, {title, unit = ''} = {}) {
  const parts = series.map(s => {
    const d = s.data;
    if (!d.length) return `${s.label || 'series'}: no data`;
    const first = d[0], last = d[d.length - 1];
    const dir = last > first ? 'up' : last < first ? 'down' : 'flat';
    const lo = Math.min(...d), hi = Math.max(...d);
    return `${s.label || 'series'}: ${dir} from ${first}${unit} to ${last}${unit}, low ${lo}${unit}, high ${hi}${unit}`;
  });
  return (title ? title + '. ' : '') + parts.join('. ') + '.';
}

/** The local calendar day as YYYY-MM-DD. Not toISOString(), which is UTC and shifts local midnight in UTC+ zones. */
export const localIsoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default {SERIES_ROLES, SERIES_DASH, seriesColor, seriesDash, dashAttr, extent, scale, linePath, smoothPath, areaPath, arcPath, ticks, quantile, summarise, localIsoDate};
