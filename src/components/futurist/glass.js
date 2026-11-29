/**
 * Pure maths behind GlassSurface, kept out of the component so it can be tested in node.
 *
 * `intensity` (0-100) drives two things that used to be fused: the blur radius of the layer that
 * blurs the backdrop, and the opacity of the tint layer above it. More intensity means more blur and
 * a more transparent tint, because the blur is what keeps text readable over a busy backdrop.
 * Contrast is a floor, not a hope: the tint opacity is never lower than the value at which the text
 * colour still reaches 4.5:1 over the WORST backdrop (pure black or pure white), so no intensity
 * can make the label unreadable.
 */

const TARGET = 4.5;

const NAMED = {
  black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255],
  gray: [128, 128, 128], grey: [128, 128, 128], silver: [192, 192, 192], yellow: [255, 255, 0],
  orange: [255, 165, 0], purple: [128, 0, 128],
};

/**
 * Parses a CSS colour to [r, g, b] bytes. Accepts #rgb, #rrggbb, #rrggbbaa, rgb()/rgba() with comma or
 * space separators (alpha is ignored: the tint layer supplies its own opacity), and a few named colours.
 * Returns null for anything else (hsl(), var(), unknown names) rather than guessing.
 * @param {unknown} input
 * @returns {[number, number, number] | null}
 */
export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const v = input.trim().toLowerCase();
  if (NAMED[v]) return NAMED[v];
  let m = /^#([0-9a-f]{3})$/.exec(v);
  if (m) return [0, 1, 2].map((i) => parseInt(m[1][i] + m[1][i], 16));
  m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(v);
  if (m) return [0, 1, 2].map((i) => parseInt(m[1].slice(i * 2, i * 2 + 2), 16));
  m = /^rgba?\(\s*(\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(\d{1,3}(?:\.\d+)?)\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/.exec(v);
  if (m) {
    const rgb = [m[1], m[2], m[3]].map((x) => Number(x));
    return rgb.every((x) => x >= 0 && x <= 255) ? rgb.map(Math.round) : null;
  }
  return null;
}

function lin(c8) {
  const c = c8 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function luminance([r, g, b]) {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** WCAG contrast ratio of two CSS colours; NaN when either cannot be parsed. */
export function contrastRatio(a, b) {
  const pa = parseColor(a), pb = parseColor(b);
  if (!pa || !pb) return NaN;
  const [hi, lo] = [luminance(pa), luminance(pb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Blend in sRGB, matching how the browser composites an alpha layer over a grey backdrop. */
function blend(tint, opacity, backdropByte) {
  return tint.map((t) => Math.round(t * opacity + backdropByte * (1 - opacity)));
}

function worstContrast(fg, tint, opacity) {
  const ratio = (px) => (luminance(fg) > luminance(px) ? luminance(fg) + 0.05 : luminance(px) + 0.05)
    / (luminance(fg) > luminance(px) ? luminance(px) + 0.05 : luminance(fg) + 0.05);
  return Math.min(ratio(blend(tint, opacity, 0)), ratio(blend(tint, opacity, 255)));
}

/**
 * Smallest opacity (to 0.01) that keeps `fg` at TARGET over both extreme backdrops.
 * Fallback: if either colour cannot be parsed the floor is 1 (fully opaque tint), the one setting
 * whose legibility does not depend on knowing the colours.
 */
function contrastFloor(fgCss, tintCss) {
  const fg = parseColor(fgCss), tint = parseColor(tintCss);
  if (!fg || !tint) return 1;
  for (let o = 0; o <= 1.0001; o += 0.01) {
    if (worstContrast(fg, tint, o) >= TARGET) return Math.min(1, Math.ceil(o * 100 - 1e-9) / 100);
  }
  return 1;
}

/**
 * @param {number} intensity 0-100
 * @param {{fg: string, tint: string}} colors text and tint colours: hex, rgb()/rgba() or a basic name (see parseColor)
 * @returns {{blur: number, opacity: number}} blur radius in px and tint opacity 0-1
 */
export function glassLayers(intensity, {fg, tint}) {
  const i = Number.isFinite(intensity) ? Math.min(100, Math.max(0, intensity)) : 50;
  const t = i / 100;
  const requested = 0.92 - 0.5 * t; /* 0.92 with no blur down to 0.42 at full blur */
  return {blur: Math.round(t * 24), opacity: Math.max(requested, contrastFloor(fg, tint))};
}
