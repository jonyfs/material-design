/**
 * Text helpers for chart axes. Pure functions, so they are unit-tested without a renderer.
 *
 * Widths are estimated from a per-character width (`charW`, about 0.55 of the font size for the
 * label scales) because a React Native Svg chart cannot measure text before it paints it.
 * An estimate that errs slightly wide is the safe side: a label dropped is a smaller defect than
 * two labels printed on top of each other.
 */

/** 1200 -> "1.2k", 2500000 -> "2.5M", 0.1+0.2 -> "0.3". A short unit ("%", "k") is appended. */
export function formatTick(v, {unit = ''} = {}) {
  const abs = Math.abs(v);
  let n = v, suffix = '';
  if (abs >= 1e9) { n = v / 1e9; suffix = 'B'; }
  else if (abs >= 1e6) { n = v / 1e6; suffix = 'M'; }
  else if (abs >= 1e3) { n = v / 1e3; suffix = 'k'; }
  const body = String(+n.toFixed(abs >= 1e3 ? 1 : 2));
  return body + suffix + unit;
}

/** Width in px of the y-axis gutter needed for these tick strings, plus a 12px gap to the plot. */
export function tickLabelWidth(strings, charW) {
  const longest = strings.reduce((m, s) => Math.max(m, String(s).length), 0);
  return longest * charW + 12;
}

/**
 * Indexes of the labels to show so none overlap. Keeps the first and the last, and spaces the rest
 * evenly. `width` is the room the labels share, in px.
 */
export function thinLabels(labels, width, charW) {
  const n = labels.length;
  if (n === 0) return [];
  if (n === 1) return [0];
  const widest = labels.reduce((m, s) => Math.max(m, String(s).length), 0) * charW + 6;
  const fit = Math.max(2, Math.floor(width / widest));
  if (fit >= n) return labels.map((_, i) => i);
  const step = Math.ceil((n - 1) / (fit - 1));
  const out = [];
  for (let i = 0; i < n - 1; i += step) out.push(i);
  // drop the last regular slot if it would sit on top of the final label
  if (out.length > 1 && n - 1 - out[out.length - 1] < step * 0.6) out.pop();
  out.push(n - 1);
  return out;
}

/** Cuts a label to `max` characters with an ellipsis. */
export function truncateLabel(text, max) {
  const s = String(text);
  if (max <= 0) return '';
  if (s.length <= max) return s;
  if (max === 1) return '…';
  return s.slice(0, max - 1).trimEnd() + '…';
}

/**
 * Places labels centred on `centers` (px), each `boxW` wide, in `lanes` alternating rows inside a
 * container `total` px wide. A box is clamped to the container, and one that would touch the previous
 * box in its lane is dropped. Returns `{left, show}` per label, in input order.
 */
export function placeLabels(centers, boxW, total, lanes = 2) {
  const lastRight = new Array(lanes).fill(-Infinity);
  return centers.map((c, i) => {
    const lane = i % lanes;
    const left = Math.max(0, Math.min(total - boxW, c - boxW / 2));
    const show = left >= lastRight[lane] + 4;
    if (show) lastRight[lane] = left + boxW;
    return {left, show};
  });
}

export default {formatTick, tickLabelWidth, thinLabels, truncateLabel, placeLabels};
