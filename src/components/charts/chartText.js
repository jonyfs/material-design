/**
 * Text helpers for chart axes. Pure functions, so they are unit-tested without a renderer.
 *
 * Label widths come from `labelWidth`: measured with the label's own font on the web, and estimated
 * by glyph class elsewhere (a React Native chart cannot measure text before it paints it). The estimate
 * errs wide on purpose: a label dropped is a smaller defect than one cut or printed over its neighbour.
 */
import tokens from '../../theme/tokens.js';
import {textFace} from '../../theme/typeface.js';

/**
 * 1200 -> "1.2k", 2500000 -> "2.5M", 0.1+0.2 -> "0.3". A short unit ("%", "k") is appended.
 * Pass the axis `step` so neighbouring ticks stay distinct: one decimal of a unit cannot show a step below a
 * tenth of it (1000..1010 all read "1k"), so such a unit is skipped and the plain number prints.
 * Precision grows past `digits` until the label is off its value by less than a tenth of `step` (or, without a
 * step, by less than half a percent): one decimal printed 1250 as "1.3k".
 */
export function formatTick(v, {unit = '', step = 0, digits = 1} = {}) {
  const tolerance = step ? Math.abs(step) / 10 : Math.abs(v) / 200;
  let parts = tickParts(v, step, digits);
  for (let d = digits + 1; d <= maxDigits(step) && Math.abs(parts.value - v) >= tolerance && tolerance > 0; d++) parts = tickParts(v, step, d);
  return parts.text + unit;
}

/** Most decimals a label may need: 6, or enough to show a tenth of a smaller step. */
function maxDigits(step) {
  const s = Math.abs(step);
  return s > 0 && s < 1e-5 ? Math.min(20, Math.ceil(-Math.log10(s)) + 1) : 6;
}

/** formatTick without the unit, plus the number the text stands for (to check a label against its tick). */
function tickParts(v, step, digits) {
  const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
  const sign = v < 0 ? -1 : 1;
  const abs = Math.abs(v);
  // pick the largest unit the value reaches; if it rounds up to 1000 of that unit, use the next one
  for (let i = 0; i < units.length; i++) {
    const [size, suffix] = units[i];
    if (abs < size) continue;
    if (step && Math.abs(step) < size / 10) continue;
    let n = +(abs / size).toFixed(digits);
    if (n >= 1000 && i > 0) {
      const [upSize, upSuffix] = units[i - 1];
      const up = +(abs / upSize).toFixed(digits);
      return {text: String(sign * up) + upSuffix, value: sign * up * upSize};
    }
    return {text: String(sign * n) + suffix, value: sign * n * size};
  }
  const n = +v.toFixed(Math.max(2, digits));
  return {text: String(n), value: n};
}

/**
 * Every label of one axis, formatted with the axis step. Use it both to size the gutter and to print the
 * labels: sizing from formatTick(t) without the step measured "1k" while the axis printed "1002.5".
 * Precision grows (up to 6 decimals, more for a smaller step) until the labels are distinct and none is off its tick by a tenth of
 * the step or more: one decimal printed 1.2M, 1.25M, 1.3M as "1.2M, 1.3M, 1.3M".
 * @param {number[]} ticks
 * @param {{unit?: string}} [options]
 * @returns {string[]}
 */
export function formatTicks(ticks, {unit = ''} = {}) {
  const step = ticks.length > 1 ? (ticks[1] ?? 0) - (ticks[0] ?? 0) : 0;
  let parts = ticks.map(t => tickParts(t, step, 1));
  for (let digits = 2; digits <= maxDigits(step); digits++) {
    const distinct = new Set(parts.map(p => p.text)).size === parts.length;
    const close = !step || parts.every((p, i) => Math.abs(p.value - (ticks[i] ?? 0)) < Math.abs(step) / 10);
    if (distinct && close) break;
    parts = ticks.map(t => tickParts(t, step, digits));
  }
  return parts.map(p => p.text + unit);
}

/*
 * Advance width per glyph class, in em, rounded up to cover both Roboto and the wider fallback faces a
 * browser without Roboto uses (DejaVu Sans on Linux CI measured "February" at 61px and "100%" at 33px at
 * 11px, where an average 6.4px glyph allowed 52 and 26).
 */
const NARROW = new Set("ijlI.,:;'|!");
const SEMI = new Set('frt-()[]{}/ "`');
const WIDE = new Set('mwMW%@');
function glyphEm(ch) {
  if (NARROW.has(ch)) return 0.32;
  if (SEMI.has(ch)) return 0.45;
  if (WIDE.has(ch)) return 1;
  if (ch >= '0' && ch <= '9') return 0.64;
  if (ch >= 'a' && ch <= 'z') return 0.62;
  if (ch >= 'A' && ch <= 'Z') return 0.76;
  return 1; // other symbols, accented and non-Latin letters, emoji: a full em
}

let ctx2d; // one shared canvas context on the web; null once we know there is none
const measured = new Map();
const MEASURED_MAX = 1000;
function measureOnWeb(text, font) {
  if (ctx2d === undefined) {
    ctx2d = null;
    try {
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') ctx2d = document.createElement('canvas').getContext('2d') ?? null;
    } catch { ctx2d = null; }
  }
  if (!ctx2d) return null;
  const key = font + '|' + text;
  if (measured.has(key)) return measured.get(key);
  ctx2d.font = font;
  const w = ctx2d.measureText(text).width;
  if (!(w >= 0)) return null;
  /* A web font still loading is measured in its fallback and must not be cached for good. */
  const loaded = typeof document === 'undefined' || !document.fonts || document.fonts.check(font, text);
  /* Bounded: live charts print a new value string on every tick, so an unbounded map grew for the page's life. */
  if (loaded) {
    if (measured.size >= MEASURED_MAX) measured.clear();
    measured.set(key, w);
  }
  return loaded ? w : null;
}

const LABEL_FAMILY = textFace({typeface: tokens.typeface}, 'plain', 'web').fontFamily ?? 'sans-serif';

/** `text` in the letters it is painted with: a `textTransform: 'uppercase'` label is wider than the string it is given. */
function asDrawn(text, textTransform) {
  const s = String(text ?? '');
  return textTransform === 'uppercase' ? s.toUpperCase() : s;
}

/**
 * Width in px of one line of label text. Defaults are the `labelSmall` scale (11px, weight 500, 0.5px
 * tracking) in the theme's plain face. On the web the text is measured with that font (the browser resolves
 * the same family stack the label is drawn in); off the web, or while the font is still loading, the
 * conservative glyph-class estimate is used, and the measurement never goes below it while unloaded.
 * @param {string} text
 * @param {LabelFont} [options]
 * @returns {number}
 */
export function labelWidth(text, {fontSize = 11, letterSpacing = 0.5, fontWeight = '500', fontFamily = LABEL_FAMILY, textTransform} = {}) {
  const s = asDrawn(text, textTransform);
  if (!s) return 0;
  const chars = [...s];
  const tracking = letterSpacing * chars.length;
  const web = measureOnWeb(s, `${fontWeight} ${fontSize}px ${fontFamily}`);
  if (web != null) return Math.ceil(web + tracking);
  return chars.reduce((w, ch) => w + glyphEm(ch) * fontSize, 0) + tracking;
}

/**
 * The font the width helpers measure with: a family name, or the metrics of a `labelSmall` that is not the token's.
 * @typedef {{fontSize?: number, letterSpacing?: number, fontWeight?: string, fontFamily?: string, textTransform?: string | undefined}} LabelFont
 */

/**
 * `font` as the options `labelWidth` takes.
 * @param {string | LabelFont | undefined} font
 * @returns {LabelFont | undefined}
 */
export function toFont(font) {
  return typeof font === 'string' ? {fontFamily: font} : font;
}

/**
 * Room one label needs: the wider of the average glyph (`charW`, given for 11px and 0.5 tracking, scaled to the
 * font) and `labelWidth`.
 * @param {string} text
 * @param {number} charW
 * @param {string | LabelFont} [font]
 */
export function labelRoom(text, charW, font) {
  const options = toFont(font);
  const {fontSize = 11, letterSpacing = 0.5} = options ?? {};
  return Math.max(asDrawn(text, options?.textTransform).length * (charW * fontSize / 11 + letterSpacing - 0.5), labelWidth(String(text), options));
}

/**
 * Width in px of the y-axis gutter needed for these tick strings, plus a 12px gap to the plot: the wider of
 * `charW` per character and the label's `labelWidth` (an average glyph cut "100%" and "1kMW").
 * `font` is what the labels are drawn in (see `LabelFont`); left out, the shipped `labelSmall`.
 * @param {string[]} strings
 * @param {number} charW
 * @param {string | LabelFont} [font]
 */
export function tickLabelWidth(strings, charW, font) {
  const widest = strings.reduce((m, s) => Math.max(m, labelRoom(s, charW, font)), 0);
  return Math.ceil(widest) + 12;
}

/**
 * Indexes of the labels to show so none overlap. Keeps the first and the last, and spaces the rest
 * evenly. `width` is the room the labels share, in px; `font` what they are drawn in.
 * @param {string[]} labels
 * @param {number} width
 * @param {number} charW
 * @param {string | LabelFont} [font]
 */
export function thinLabels(labels, width, charW, font) {
  const n = labels.length;
  if (n === 0) return [];
  if (n === 1) return [0];
  const widest = labels.reduce((m, s) => Math.max(m, labelRoom(s, charW, font)), 0) + 6;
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

/**
 * Boxes for axis labels that are wider than the thinning planned for: each as wide as its text, centred on its
 * mark, kept inside `total`, and left out where it would touch the one before it or the last one, which stays.
 * @param {{i: number, center: number, width: number}[]} items in axis order
 * @param {number} total
 * @returns {{i: number, left: number, width: number}[]}
 */
export function fitLabels(items, total) {
  const boxes = items.map(({i, center, width}) => {
    const w = Math.min(Math.ceil(width), total);
    return {i, left: Math.max(0, Math.min(total - w, center - w / 2)), width: w};
  });
  const last = boxes.pop();
  if (!last) return boxes;
  const out = [];
  let right = -Infinity;
  for (const box of boxes) {
    if (box.left < right + 4 || box.left + box.width + 4 > last.left) continue;
    out.push(box);
    right = box.left + box.width;
  }
  out.push(last);
  return out;
}

/**
 * Boxes in axis order, their text at least 4px apart: where two come closer, the pair splits the room between them at
 * its middle. The slots of a line chart's first and last labels, clamped inside the container, can reach most of the
 * way across it. `ink` is the width of a box's text, centred in it; left out, the text is taken to fill the box, so
 * boxes that overlap or only touch are separated. Overlapping boxes whose short texts stand apart are left alone.
 * @param {{i: number, left: number, width: number, ink?: number}[]} boxes
 * @returns {{i: number, left: number, width: number, ink?: number}[]}
 */
export function keepApart(boxes) {
  const out = boxes.map((b) => ({...b}));
  const half = (x) => Math.min(x.ink ?? x.width, x.width) / 2;
  const cut = new Set();
  for (let k = 1; k < out.length; k++) {
    const a = out[k - 1], b = out[k];
    /* 1e-6: text filling its cut box measures 3.9999999999999 of the 4px between them. */
    if (cut.has(k) || b.left + b.width / 2 - half(b) - (a.left + a.width / 2 + half(a)) >= 4 - 1e-6) continue;
    const middle = (a.left + a.width + b.left) / 2;
    const right = b.left + b.width;
    a.width = Math.max(0, middle - 2 - a.left);
    b.left = middle + 2;
    b.width = Math.max(0, right - b.left);
    /* Cutting `a` moved its centred text towards the label before it, which was judged on the wider box: look again.
       Each pair is cut once, so this ends (a box cut to nothing would otherwise be cut for ever); later cuts only
       move box edges further apart, so once is enough. */
    cut.add(k);
    if (k > 1) k -= 2;
  }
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
  const result = new Array(centers.length);
  // Walk left to right whatever the input order (stable for equal positions); lanes follow the sorted order.
  const order = centers.map((c, i) => i).sort((a, b) => centers[a] - centers[b] || a - b);
  order.forEach((idx, rank) => {
    const lane = rank % lanes;
    const left = Math.max(0, Math.min(total - boxW, centers[idx] - boxW / 2));
    const show = left >= lastRight[lane] + 4;
    if (show) lastRight[lane] = left + boxW;
    result[idx] = {left, show};
  });
  return result;
}

/**
 * Centres (px) for labels stacked along one axis so none is closer than `gap` to the next, each as near its
 * own value as that allows, inside [lo, hi]. Labels keep their order; a NaN (missing value) passes through.
 * Slope chart end labels of series that start or end close together printed on top of each other.
 * @param {number[]} ys
 * @param {number} gap
 * @param {number} lo
 * @param {number} hi
 * @returns {number[]}
 */
export function dodgeLabels(ys, gap, lo, hi) {
  const out = ys.slice();
  const order = ys.map((_, i) => i).filter(i => Number.isFinite(ys[i])).sort((a, b) => ys[a] - ys[b] || a - b);
  if (!order.length) return out;
  const pos = order.map(i => ys[i]);
  // push down from the top, then pull back up from the bottom edge, then keep the top edge
  for (let k = 0; k < pos.length; k++) pos[k] = Math.max(pos[k], k ? pos[k - 1] + gap : lo);
  for (let k = pos.length - 1; k >= 0; k--) pos[k] = Math.min(pos[k], k < pos.length - 1 ? pos[k + 1] - gap : hi);
  for (let k = 0; k < pos.length; k++) pos[k] = Math.max(pos[k], lo);
  order.forEach((idx, k) => { out[idx] = pos[k]; });
  return out;
}

/** [r, g, b] (0-255) of "#rgb", "#rrggbb", "rgb(...)" or "rgba(...)" (alpha is ignored: the colour is read as opaque), else null. */
export function parseColor(c) {
  const s = String(c ?? '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return [...m[1]].map((h) => parseInt(h + h, 16));
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/i.exec(s);
  if (m) {
    const v = [m[1], m[2], m[3]].map(Number);
    return v.every((n) => n <= 255) ? v : null;
  }
  return null;
}

const warned = new Set();
/** Dev warning, once per (where, colour), so a chart that redraws on every frame does not flood the console. */
function warnOnce(where, c, rest) {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') return;
  const key = where + '|' + String(c);
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`${where}: cannot read colour "${c}"; accepted: #rgb, #rrggbb, rgb(), rgba(). ${rest}`);
}

const hex = (c) => parseColor(c) ?? [0, 0, 0];

/** Colour `fg` painted at `alpha` over opaque `bg` (both #rgb, #rrggbb, rgb() or rgba()), as "#rrggbb". */
export function blend(fg, bg, alpha) {
  for (const c of [fg, bg]) if (!parseColor(c)) warnOnce('blend', c, 'Reading it as black.');
  const a = hex(fg), b = hex(bg);
  return '#' + a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}

/** WCAG 2.x contrast ratio of two colours (#rgb, #rrggbb, rgb() or rgba()), 1 to 21. */
export function contrastRatio(c1, c2) {
  const lum = (c) => {
    const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(c1), lum(c2)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The first of `preferred` that reads at `min` contrast on `bg`; otherwise the better of black and white
 * (one of them always reaches 4.5). Lets a tinted cell keep its text legible whatever the tint is.
 */
export function readableOn(bg, preferred, min = 4.5) {
  if (!parseColor(bg)) {
    /* A background we cannot read (a named colour, var(), hsl()) has no measurable contrast: keep the caller's first choice. */
    warnOnce('readableOn', bg, 'Using the first preferred colour.');
    return preferred[0] ?? '#000000';
  }
  for (const c of preferred) if (contrastRatio(c, bg) >= min) return c;
  return contrastRatio('#000000', bg) >= contrastRatio('#ffffff', bg) ? '#000000' : '#ffffff';
}

/**
 * Legend entries for the parts of a part-to-whole chart (waffle) that draw something: a named part with a
 * positive value, with the colour index it is drawn in. A zero part was listed with no square to match it.
 * @param {{label?: string, value: number}[]} slices
 * @returns {{label: string, index: number}[]}
 */
export function legendSlices(slices) {
  return slices.flatMap((s, index) => (s.label && s.value > 0 ? [{label: s.label, index}] : []));
}

/** Legend entries for the series a ComboChart really draws, each with the colour index it is drawn in (bars 0, line 1). */
export function comboLegendSeries({bars, line} = {}, barsLabel = 'Bars', lineLabel = 'Line') {
  const out = [];
  if (bars?.data?.length) out.push({label: bars.label || barsLabel, index: 0});
  if (line?.data?.length) out.push({label: line.label || lineLabel, index: 1});
  return out;
}

/**
 * Accessible name of a ComboChart: title, then one clause per drawn series, so no clause or separator dangles.
 * @param {{title?: string | undefined, bars?: {data?: number[], label?: string} | undefined, line?: {data?: number[], label?: string} | undefined, barUnit?: string, lineUnit?: string}} [o]
 */
export function comboAriaLabel({title, bars, line, barUnit = '', lineUnit = ''} = {}) {
  const bd = (bars?.data || []).filter(Number.isFinite), ld = (line?.data || []).filter(Number.isFinite);
  const parts = [`${title || 'Combo chart'}.`];
  const clauses = [];
  if (bd.length) clauses.push(`${bars.label || 'bars'} ${bd[0]}${barUnit} to ${bd[bd.length - 1]}${barUnit} on the left axis`);
  if (ld.length) clauses.push(`${line.label || 'line'} ${ld[0]}${lineUnit} to ${ld[ld.length - 1]}${lineUnit} on the right axis`);
  if (clauses.length) parts.push(clauses.join('; ') + '.');
  return parts.join(' ');
}

export default {toFont, labelRoom, fitLabels, keepApart, comboAriaLabel, parseColor, comboLegendSeries, legendSlices, formatTick, formatTicks, labelWidth, tickLabelWidth, thinLabels, truncateLabel, placeLabels, dodgeLabels, blend, contrastRatio, readableOn};
